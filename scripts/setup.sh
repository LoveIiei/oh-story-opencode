#!/bin/bash
# oh-story-opencode Setup Script (Unix/Mac)
set -euo pipefail

SCRIPT_VERSION="1.0.0"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "============================================================"
echo "  oh-story-opencode Setup v${SCRIPT_VERSION}"
echo "============================================================"

# ─── Argument parsing ───

TARGET="${1:-}"
SOURCE="${2:-}"
FORCE=false

while [[ $# -gt 0 ]]; do
    case "$1" in
        --target) TARGET="$2"; shift 2 ;;
        --source) SOURCE="$2"; shift 2 ;;
        --force) FORCE=true; shift ;;
        -f) FORCE=true; shift ;;
        *) shift ;;
    esac
done

# ─── Helpers ───

is_oh_story_repo() {
    local dir="$1"
    [[ -f "$dir/.opencode/skills/story-setup/SKILL.md" ]]
}

copy_dir_merge() {
    local src="$1"
    local dst="$2"
    local skip_existing="${3:-true}"

    if [[ ! -d "$src" ]]; then
        return 0
    fi
    mkdir -p "$dst"

    local copied=0 skipped=0
    while IFS= read -r -d '' src_file; do
        local rel_path="${src_file#$src/}"
        local dst_file="$dst/$rel_path"
        local dst_dir
        dst_dir="$(dirname "$dst_file")"
        mkdir -p "$dst_dir"

        if [[ "$skip_existing" == "true" && -f "$dst_file" ]]; then
            echo "  SKIP: $rel_path (already exists)"
            ((skipped++)) || true
        else
            cp "$src_file" "$dst_file"
            echo "  COPY: $rel_path"
            ((copied++)) || true
        fi
    done < <(find "$src" -type f -print0)
}

merge_opencode_json() {
    local template_path="$1"
    local target_path="$2"

    if [[ ! -f "$template_path" ]]; then
        echo "  WARNING: Template opencode.json not found at: $template_path"
        return 1
    fi

    # Use python3 for reliable JSON merging
    local python_script=$(cat <<'PYEOF'
import json, sys

template_path, target_path = sys.argv[1], sys.argv[2]

with open(template_path, 'r', encoding='utf-8') as f:
    template = json.load(f)

target = {}
if __import__('os').path.exists(target_path):
    with open(target_path, 'r', encoding='utf-8') as f:
        target = json.load(f)

changes = []

# Merge instructions (unique paths, append new)
tgt_instructions = target.get('instructions', [])
tpl_instructions = template.get('instructions', [])
added = 0
for instr in tpl_instructions:
    if instr not in tgt_instructions:
        tgt_instructions.append(instr)
        changes.append(f'+ instructions: {instr}')
        added += 1
target['instructions'] = tgt_instructions
if added == 0:
    print('  instructions: no new entries to add')

# Merge skills.paths
tgt_skills_paths = target.get('skills', {}).get('paths', [])
tpl_skills_paths = template.get('skills', {}).get('paths', [])
added_sp = 0
for p in tpl_skills_paths:
    if p not in tgt_skills_paths:
        tgt_skills_paths.append(p)
        changes.append(f'+ skills.paths: {p}')
        added_sp += 1
if 'skills' not in target:
    target['skills'] = {}
target['skills']['paths'] = tgt_skills_paths
if added_sp == 0:
    print('  skills.paths: no new entries to add')

# Merge agents (add new, skip existing)
tgt_agents = target.get('agent', {})
tpl_agents = template.get('agent', {})
added_ag = 0
for name, config in tpl_agents.items():
    if name not in tgt_agents:
        tgt_agents[name] = config
        changes.append(f'+ agent: {name}')
        added_ag += 1
    else:
        print(f'  SKIP agent: {name} (already exists)')
target['agent'] = tgt_agents
if added_ag == 0:
    print('  agent: no new agents to add')

# Merge commands (add new, skip existing)
tgt_cmds = target.get('command', {})
tpl_cmds = template.get('command', {})
added_cmd = 0
for name, config in tpl_cmds.items():
    if name not in tgt_cmds:
        tgt_cmds[name] = config
        changes.append(f'+ command: {name}')
        added_cmd += 1
    else:
        print(f'  SKIP command: {name} (already exists)')
target['command'] = tgt_cmds
if added_cmd == 0:
    print('  command: no new commands to add')

# Preserve $schema
if '$schema' not in target and '$schema' in template:
    target['$schema'] = template['$schema']

# Write merged config
with open(target_path, 'w', encoding='utf-8') as f:
    json.dump(target, f, indent=2, ensure_ascii=False)

if changes:
    print(f'  opencode.json merged ({len(changes)} additions):')
    for c in changes:
        print(f'    {c}')
else:
    print('  opencode.json: no new entries to add')
PYEOF
)
    python3 -c "$python_script" "$template_path" "$target_path"
}

# ─── Main ───

CURRENT_DIR="$(pwd)"
SOURCE_PATH=""
TARGET_PATH=""

if is_oh_story_repo "$CURRENT_DIR"; then
    echo "Detected: oh-story-opencode source repository"
    echo "Mode: Deploy TO a target user project"
    SOURCE_PATH="$(cd "$CURRENT_DIR" && pwd)"

    if [[ -z "$TARGET" ]]; then
        read -r -p "Enter target project directory path: " TARGET
    fi
    if [[ ! -d "$TARGET" ]]; then
        echo "ERROR: Target directory does not exist: $TARGET"
        exit 1
    fi
    TARGET_PATH="$(cd "$TARGET" && pwd)"
else
    echo "Detected: User project directory"
    echo "Mode: Deploy FROM a source oh-story-opencode clone"
    TARGET_PATH="$(cd "$CURRENT_DIR" && pwd)"

    if [[ -z "$SOURCE" ]]; then
        read -r -p "Enter source oh-story-opencode directory path: " SOURCE
    fi
    if [[ ! -d "$SOURCE" ]]; then
        echo "ERROR: Source directory does not exist: $SOURCE"
        exit 1
    fi
    SOURCE_PATH="$(cd "$SOURCE" && pwd)"
    if ! is_oh_story_repo "$SOURCE_PATH"; then
        echo "ERROR: Source directory does not appear to be an oh-story-opencode clone: $SOURCE_PATH"
        exit 1
    fi
fi

echo ""
echo "Source: $SOURCE_PATH"
echo "Target: $TARGET_PATH"
echo ""

# Confirm unless --force
if [[ "$FORCE" != true ]]; then
    read -r -p "Proceed with deployment? [Y/n] " confirm
    if [[ "$confirm" != "" && "$confirm" != "Y" && "$confirm" != "y" ]]; then
        echo "Aborted."
        exit 0
    fi
fi

# ─── Step 1: Copy .opencode/ directory ───
echo "── Copying .opencode/ directory ──"
copy_dir_merge "$SOURCE_PATH/.opencode" "$TARGET_PATH/.opencode" true

# ─── Step 2: Merge opencode.json ───
echo "── Merging opencode.json ──"
merge_opencode_json "$SOURCE_PATH/opencode.json" "$TARGET_PATH/opencode.json"

# ─── Step 3: Copy templates/ directory ───
echo "── Copying templates/ directory ──"
copy_dir_merge "$SOURCE_PATH/templates" "$TARGET_PATH/templates" true

# ─── Step 4: Copy AGENTS.md template if not exists ───
AGENTS_TMPL="$SOURCE_PATH/templates/AGENTS.md.tmpl"
AGENTS_DEST="$TARGET_PATH/AGENTS.md"
if [[ -f "$AGENTS_TMPL" && ! -f "$AGENTS_DEST" ]]; then
    cp "$AGENTS_TMPL" "$AGENTS_DEST"
    echo "  COPY: AGENTS.md (from template)"
elif [[ -f "$AGENTS_DEST" ]]; then
    echo "  SKIP: AGENTS.md (already exists)"
fi

# ─── Step 5: Copy context template to 追踪/ if not exists ───
CTX_TMPL="$SOURCE_PATH/templates/上下文.md.tmpl"
CTX_DEST="$TARGET_PATH/追踪/上下文.md"
if [[ -f "$CTX_TMPL" ]]; then
    mkdir -p "$TARGET_PATH/追踪"
    if [[ ! -f "$CTX_DEST" ]]; then
        cp "$CTX_TMPL" "$CTX_DEST"
        echo "  COPY: 追踪/上下文.md (from template)"
    else
        echo "  SKIP: 追踪/上下文.md (already exists)"
    fi
fi

# ─── Step 6: Create .story-deployed ───
DEPLOY_DATE="$(date '+%Y-%m-%d')"
printf '%s\n%s\n' "$SCRIPT_VERSION" "$DEPLOY_DATE" > "$TARGET_PATH/.story-deployed"
echo "  CREATED: .story-deployed (v${SCRIPT_VERSION}, ${DEPLOY_DATE})"

# ─── Complete ───
echo ""
echo "============================================================"
echo "  Deployment Complete!"
echo "============================================================"
echo ""
echo "Next steps:"
echo "  1. Restart your OpenCode session in this project"
echo '  2. Use /story or say "开始写书" to enter the writing flow'
echo "  3. Available agents: @story-architect @character-designer"
echo "     @narrative-writer @consistency-checker @story-researcher"
echo "     @story-explorer @chapter-extractor"
echo ""
echo "Happy writing!"
