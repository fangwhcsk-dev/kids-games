/**
 * ✈️ 字母射手 3D - Claude Code 终端版
 * 在命令行中运行的字母射击游戏
 *
 * 使用: node shooter3d-cli.js
 */

const readline = require('readline');

// ============================================================
//  CONFIG
// ============================================================
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const W = 50;  // terminal width
const H = 18;  // terminal height

// ============================================================
//  STATE
// ============================================================
let state = {
    health: 100, maxHealth: 100, score: 0, kills: 0, combo: 0, maxCombo: 0,
    timeLeft: 120, levelUpPts: 0, shieldCharges: 0,
    healCd: 0, healMaxCd: 20,
    isBossFight: false, bossAlive: false, bossHealth: 0,
    gameTime: 0, letterSpeed: 1.0, difficultyTimer: 0,
    spawned: [],  // { letter, x, y, hp, isBoss, speed }
    bullets: [],  // { x, y, target }
    particles: [], // { x, y, char, life }
    activeUpgrades: {},
    regenTimer: 0,
};

const ALL_UPGRADES = [
    { id:'time', emoji:'⏰', name:'时间+3s', desc:'击杀+3秒', maxLv:3 },
    { id:'combo', emoji:'💫', name:'连击x2', desc:'连击分翻倍', maxLv:3 },
    { id:'regen', emoji:'❤️', name:'自回血', desc:'3秒回1HP', maxLv:3 },
    { id:'shield', emoji:'🛡️', name:'能量盾', desc:'挡2次伤害', maxLv:3 },
];

let currentUpgradeChoices = [];
let levelUpActive = false;
let gameOver = false;
let gameRunning = false;

// ============================================================
//  TERMINAL SETUP
// ============================================================
readline.emitKeypressEvents(process.stdin);
if (process.stdin.isTTY) process.stdin.setRawMode(true);
process.stdin.on('keypress', (str, key) => {
    if (!gameRunning) return;
    if (key && key.name === 'escape') { quit(); return; }
    if (levelUpActive) {
        const n = parseInt(str);
        if (n >= 1 && n <= 3) pickUpgrade(n - 1);
        return;
    }
    const ch = str ? str.toUpperCase() : '';
    if (ch === 'E') { useSkill(); return; }
    if (ch.length === 1 && LETTERS.includes(ch)) {
        handleKey(ch);
    }
});

process.stdout.on('resize', () => {});

function quit() {
    gameRunning = false;
    if (process.stdin.isTTY) process.stdin.setRawMode(false);
    process.exit(0);
}

// ============================================================
//  GAME LOGIC
// ============================================================
function startGame() {
    state = {
        health: 100, maxHealth: 100, score: 0, kills: 0,
        combo: 0, maxCombo: 0, timeLeft: 120, levelUpPts: 0,
        shieldCharges: 0, healCd: 0, healMaxCd: 20,
        isBossFight: false, bossAlive: false, bossHealth: 0,
        gameTime: 0, letterSpeed: 1.0, difficultyTimer: 0,
        spawned: [], bullets: [], particles: [],
        activeUpgrades: {}, regenTimer: 0,
    };
    gameOver = false;
    gameRunning = true;
    levelUpActive = false;
    currentUpgradeChoices = [];
    gameLoop();
}

function spawnLetter(isBoss) {
    if (state.spawned.length >= 6) return;
    const letter = LETTERS[Math.floor(Math.random() * LETTERS.length)];
    const hp = isBoss ? 3 + Math.floor(state.kills / 8) : 1;
    state.spawned.push({
        letter, x: 5 + Math.random() * (W - 12), y: 2 + Math.random() * (H - 6),
        hp, isBoss: !!isBoss, speed: isBoss ? 0.3 : (0.3 + Math.random() * 0.2),
        phase: Math.random() * Math.PI * 2,
    });
    if (isBoss) { state.isBossFight = true; state.bossAlive = true; state.bossHealth = hp; }
}

function spawnNPC() {
    if (state.spawned.length >= 6) return;
    const letter = LETTERS[Math.floor(Math.random() * LETTERS.length)];
    state.spawned.push({
        letter, x: 5 + Math.random() * (W - 12), y: 2 + Math.random() * (H - 6),
        hp: 1, isBoss: false, npcType: 'health',
        speed: 0.2, phase: Math.random() * Math.PI * 2,
    });
}

function handleKey(ch) {
    // Find nearest matching target
    const targets = state.spawned.filter(t => t.letter === ch && t.hp > 0 && !t.npcType);
    const npc = state.spawned.find(t => t.letter === ch && t.hp > 0 && t.npcType === 'health');
    const boss = state.spawned.find(t => t.letter === ch && t.isBoss && t.hp > 0);

    let target = targets.length > 0 ? targets[0] : null;
    if (!target && npc) target = npc;
    if (!target && boss) target = boss;

    if (!target) {
        state.health = Math.max(0, state.health - 5);
        state.combo = 0;
        addParticles(12, '💥');
        if (state.health <= 0) endGame();
        return;
    }

    // Hit!
    state.combo++;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    addParticles(8, '✨');

    if (target.npcType === 'health') {
        const heal = 15;
        state.health = Math.min(state.maxHealth, state.health + heal);
        state.spawned = state.spawned.filter(t => t !== target);
        addParticles(15, '💚');
        return;
    }

    target.hp--;
    if (target.hp <= 0) {
        // Killed
        state.kills++;
        state.score += 10 + Math.floor(state.combo / 3) * 2 * (state.activeUpgrades.combo ? 2 : 1);
        state.timeLeft += 3;
        addParticles(20, '💥');
        state.spawned = state.spawned.filter(t => t !== target);

        if (target.isBoss) {
            state.isBossFight = false; state.bossAlive = false;
            state.score += 50;
            state.timeLeft += 15;
            state.levelUpPts++;
            levelUp();
        } else {
            if (state.kills % 8 === 0 && !state.bossAlive) spawnLetter(true);
            if (state.kills % 10 === 0) { state.levelUpPts++; levelUp(); }
        }
    }
}

function useSkill() {
    if (state.healCd > 0) return;
    const h = 30;
    state.health = Math.min(state.maxHealth, state.health + h);
    state.healCd = state.healMaxCd;
    addParticles(15, '💚');
}

// ============================================================
//  LEVEL UP
// ============================================================
function levelUp() {
    if (state.levelUpPts <= 0 || gameOver) return;
    state.levelUpPts--;
    const available = ALL_UPGRADES.filter(u => (state.activeUpgrades[u.id] || 0) < u.maxLv);
    if (available.length === 0) return;
    const shuffled = available.sort(() => Math.random() - 0.5);
    currentUpgradeChoices = shuffled.slice(0, 3);
    levelUpActive = true;
    render();
}

function pickUpgrade(idx) {
    const upg = currentUpgradeChoices[idx];
    if (!upg) { levelUpActive = false; return; }
    const lv = (state.activeUpgrades[upg.id] || 0) + 1;
    state.activeUpgrades[upg.id] = lv;
    if (upg.id === 'shield') state.shieldCharges += 2;
    levelUpActive = false;
    render();
}

function endGame() {
    gameOver = true;
    gameRunning = false;
    render();
}

// ============================================================
//  PARTICLES
// ============================================================
function addParticles(count, char) {
    for (let i = 0; i < count; i++) {
        state.particles.push({
            x: W / 2 + (Math.random() - 0.5) * 10,
            y: H / 2 + (Math.random() - 0.5) * 5,
            char: ['*','•','+','✨','💥'][Math.floor(Math.random()*5)],
            life: 0.3 + Math.random() * 0.5,
            maxLife: 0.8,
            vx: (Math.random() - 0.5) * 3,
            vy: (Math.random() - 0.5) * 2,
        });
    }
}

// ============================================================
//  RENDER
// ============================================================
function render() {
    const output = [];

    // Title bar
    const hpBar = '█'.repeat(Math.max(0, Math.floor(state.health / 100 * 20)));
    const hpEmpty = '░'.repeat(Math.max(0, 20 - hpBar.length));
    const timer = `${Math.floor(state.timeLeft / 60)}:${String(Math.floor(state.timeLeft % 60)).padStart(2, '0')}`;
    const gunLv = Object.keys(state.activeUpgrades).length;

    output.push(`\x1b[96m✈️ 字母射手 3D  \x1b[0m❤️ ${hpBar}\x1b[31m${hpEmpty}\x1b[0m ${Math.ceil(state.health)}  ⏱️ ${timer}  💀 ${state.kills}  ⬆️ Lv.${gunLv}`);
    output.push('─'.repeat(W));

    // Game field
    if (gameOver) {
        output.push('');
        output.push(`\x1b[31m   💀 游戏结束！\x1b[0m`);
        output.push(`   得分: \x1b[93m${state.score}\x1b[0m  击杀: \x1b[93m${state.kills}\x1b[0m  连击: \x1b[93m${state.maxCombo}\x1b[0m`);
        output.push(`   按 \x1b[92mEnter\x1b[0m 重新开始 或 \x1b[92mESC\x1b[0m 退出`);
    } else if (levelUpActive) {
        output.push('');
        output.push('\x1b[95m   ⬆️ 选择升级！\x1b[0m');
        currentUpgradeChoices.forEach((u, i) => {
            const lv = state.activeUpgrades[u.id] || 0;
            output.push(`  \x1b[93m[${i+1}]\x1b[0m ${u.emoji} \x1b[97m${u.name}\x1b[0m — ${u.desc}  \x1b[95m Lv.${lv}→${lv+1}/${u.maxLv}\x1b[0m`);
        });
        output.push('  按 \x1b[92m1/2/3\x1b[0m 选择');
    } else {
        // Play field with enemies
        const field = Array.from({ length: H }, () => Array(W).fill(' '));

        // Draw enemies
        state.spawned.forEach(t => {
            const x = Math.round(t.x);
            const y = Math.round(t.y);
            if (x >= 0 && x < W && y >= 0 && y < H) {
                if (t.isBoss) {
                    field[y][x] = '\x1b[31mB\x1b[0m';
                    if (y + 1 < H) { field[y + 1][x] = '\x1b[31mO\x1b[0m'; }
                    if (y + 2 < H) { field[y + 2][x] = `\x1b[91m${t.letter}\x1b[0m`; }
                } else if (t.npcType === 'health') {
                    field[y][x] = '\x1b[32m❤️\x1b[0m';
                } else {
                    const colors = ['\x1b[36m', '\x1b[34m', '\x1b[33m', '\x1b[35m'];
                    const c = colors[t.letter.charCodeAt(0) % colors.length];
                    field[y][x] = `${c}${t.letter}\x1b[0m`;
                }
            }
        });

        // Draw field
        field.forEach(row => {
            let line = '';
            for (const ch of row) {
                if (ch.startsWith('\x1b')) line += ch;
                else line += ch;
            }
            output.push(line);
        });

        // Info bar
        const mode = state.isBossFight ? '\x1b[31m💀 BOSS 战\x1b[0m' : '\x1b[36m▶️ 游戏中\x1b[0m';
        const cd = state.healCd > 0 ? ` ❤️ 冷却 ${Math.ceil(state.healCd)}s` : ' ❤️ \x1b[92m就绪\x1b[0m';
        output.push(`─'.repeat(W)`);
        output.push(`${mode}  连击: \x1b[93m${state.combo}\x1b[0m  得分: \x1b[93m${state.score}\x1b[0m${cd}  [E]回血 [ESC]退出`);
    }

    // Clear and print
    console.clear();
    console.log(output.join('\n'));
}

// ============================================================
//  GAME LOOP
// ============================================================
let lastTime = Date.now();

function gameLoop() {
    if (!gameRunning && !gameOver) return;

    const now = Date.now();
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    if (!gameOver && !levelUpActive) {
        update(dt);
    }

    render();

    if (gameRunning || gameOver) {
        setTimeout(gameLoop, 100);
    }
}

function update(dt) {
    state.gameTime += dt;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) { state.timeLeft = 0; endGame(); return; }

    // Heal cooldown
    if (state.healCd > 0) state.healCd -= dt;
    if (state.healCd < 0) state.healCd = 0;

    // Regen upgrade
    if (state.activeUpgrades.regen) {
        state.regenTimer += dt;
        if (state.regenTimer > 3) { state.regenTimer = 0; state.health = Math.min(state.maxHealth, state.health + state.activeUpgrades.regen); }
    }

    // Spawn
    const spawnRate = state.isBossFight ? 0.08 : Math.min(0.25, 0.15 + state.kills * 0.002);
    if (Math.random() < spawnRate && state.spawned.filter(t => !t.isBoss).length < 6) {
        if (state.kills > 3 && Math.random() < 0.1 && !state.isBossFight) spawnNPC();
        else spawnLetter(false);
    }

    // Move enemies
    state.spawned.forEach(t => {
        t.phase += dt * t.speed * 2;
        t.x += Math.sin(t.phase) * 0.3;
        t.y += Math.cos(t.phase * 0.7) * 0.2;
        // Move toward bottom
        t.y += dt * 0.5;

        // Check if passed
        if (t.y > H + 2) {
            if (t.isBoss) state.health -= 25;
            else state.health -= 3;
            state.spawned = state.spawned.filter(x => x !== t);
            if (state.health <= 0) endGame();
        }
    });

    // Difficulty
    state.difficultyTimer += dt;
    if (state.difficultyTimer > 15 && state.letterSpeed < 3) {
        state.letterSpeed += 0.1;
        state.difficultyTimer = 0;
    }
}

// ============================================================
//  START
// ============================================================
console.clear();
console.log(`
\x1b[96m  ✈️ 字母射手 3D — Claude Code 终端版\x1b[0m

  \x1b[90m┌────────────────────────────────────────┐\x1b[0m
  \x1b[90m│\x1b[0m  按键盘 \x1b[93mA-Z\x1b[0m 射击飞来的字母敌机          \x1b[90m│\x1b[0m
  \x1b[90m│\x1b[0m  按错扣血 ❤️  击杀得分 🪙               \x1b[90m│\x1b[0m
  \x1b[90m│\x1b[0m  按 \x1b[92mE\x1b[0m 回血  按 \x1b[92m1/2/3\x1b[0m 选择升级         \x1b[90m│\x1b[0m
  \x1b[90m│\x1b[0m  每 8 击杀出 BOSS 💀  120 秒限时 ⏱️     \x1b[90m│\x1b[0m
  \x1b[90m│\x1b[0m  每 10 击杀可升级 ⬆️                   \x1b[90m│\x1b[0m
  \x1b[90m│\x1b[0m  \x1b[31mESC\x1b[0m 退出                              \x1b[90m│\x1b[0m
  \x1b[90m└────────────────────────────────────────┘\x1b[0m

  按 \x1b[92mEnter\x1b[0m 开始游戏...
`);

process.stdin.once('keypress', (str, key) => {
    if (key && key.name === 'return') {
        startGame();
    }
    if (key && key.name === 'escape') {
        quit();
    }
});

// For game over restart
process.stdin.on('keypress', (str, key) => {
    if (key && key.name === 'return' && gameOver) {
        startGame();
    }
});
