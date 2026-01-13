// Matter.js モジュール
const { Engine, Render, Runner, World, Bodies, Body, Events, Mouse, MouseConstraint } = Matter;

// ゲーム設定
const config = {
    width: 600,
    height: 800,
    wallThickness: 10,
    containerHeight: 700
};

// 果物の定義（サイズと色）
const fruitTypes = [
    { name: 'さくらんぼ', radius: 25, color: '#FF0040', points: 1 },
    { name: 'いちご', radius: 35, color: '#FF4040', points: 2 },
    { name: 'ぶどう', radius: 45, color: '#8B00FF', points: 4 },
    { name: 'デコポン', radius: 55, color: '#FFA500', points: 8 },
    { name: '柿', radius: 65, color: '#FF6B35', points: 16 },
    { name: 'りんご', radius: 75, color: '#DC143C', points: 32 },
    { name: '梨', radius: 85, color: '#FFE135', points: 64 },
    { name: '桃', radius: 95, color: '#FFB6C1', points: 128 },
    { name: 'パイナップル', radius: 105, color: '#FFD700', points: 256 },
    { name: 'メロン', radius: 120, color: '#90EE90', points: 512 },
    { name: 'スイカ', radius: 140, color: '#228B22', points: 1024 }
];

// ゲーム状態
let engine, render, world;
let currentFruit = null;
let nextFruitType = 0;
let score = 0;
let gameStarted = false;
let gameOver = false;
let canDrop = true;
let dropLine;

// 初期化
function init() {
    // エンジンとワールドの作成
    engine = Engine.create();
    world = engine.world;
    engine.world.gravity.y = 1;

    // レンダラーの作成
    const canvas = document.getElementById('gameCanvas');
    render = Render.create({
        canvas: canvas,
        engine: engine,
        options: {
            width: config.width,
            height: config.height,
            wireframes: false,
            background: '#FFF8DC'
        }
    });

    Render.run(render);
    const runner = Runner.create();
    Runner.run(runner, engine);

    // 壁とフロアの作成
    createWalls();

    // ドロップライン
    dropLine = Bodies.rectangle(config.width / 2, 150, config.width - 40, 2, {
        isStatic: true,
        render: {
            fillStyle: '#FF0000',
            strokeStyle: '#FF0000'
        }
    });
    World.add(world, dropLine);

    // マウスコントロール
    const mouse = Mouse.create(canvas);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('click', handleClick);

    // 衝突イベント
    Events.on(engine, 'collisionStart', handleCollision);

    // ゲームループ
    Events.on(engine, 'afterUpdate', checkGameOver);

    // 次の果物を生成
    nextFruitType = getRandomFruitType();
    updateNextFruitPreview();

    // ボタンイベント
    document.getElementById('startBtn').addEventListener('click', startGame);
    document.getElementById('restartBtn').addEventListener('click', restartGame);
}

// 壁の作成
function createWalls() {
    const options = {
        isStatic: true,
        render: {
            fillStyle: '#8B4513'
        }
    };

    // 左壁
    World.add(world, Bodies.rectangle(
        config.wallThickness / 2,
        config.height / 2,
        config.wallThickness,
        config.height,
        options
    ));

    // 右壁
    World.add(world, Bodies.rectangle(
        config.width - config.wallThickness / 2,
        config.height / 2,
        config.wallThickness,
        config.height,
        options
    ));

    // 床
    World.add(world, Bodies.rectangle(
        config.width / 2,
        config.height - config.wallThickness / 2,
        config.width,
        config.wallThickness,
        options
    ));
}

// ランダムな果物タイプを取得（最初の5種類から）
function getRandomFruitType() {
    return Math.floor(Math.random() * 5);
}

// 次の果物プレビューを更新
function updateNextFruitPreview() {
    const preview = document.getElementById('nextFruit');
    const fruit = fruitTypes[nextFruitType];
    preview.style.background = fruit.color;
    preview.style.width = (fruit.radius / 2) + 'px';
    preview.style.height = (fruit.radius / 2) + 'px';
    preview.textContent = fruit.name;
}

// ゲーム開始
function startGame() {
    gameStarted = true;
    gameOver = false;
    document.getElementById('startBtn').style.display = 'none';
    createCurrentFruit();
}

// 現在の果物を作成
function createCurrentFruit() {
    if (!gameStarted || gameOver) return;

    const fruitType = nextFruitType;
    const fruit = fruitTypes[fruitType];

    currentFruit = Bodies.circle(config.width / 2, 100, fruit.radius, {
        isStatic: true,
        render: {
            fillStyle: fruit.color
        },
        fruitType: fruitType,
        label: 'fruit'
    });

    World.add(world, currentFruit);

    // 次の果物を準備
    nextFruitType = getRandomFruitType();
    updateNextFruitPreview();
}

// マウス移動
function handleMouseMove(event) {
    if (!currentFruit || !gameStarted || gameOver) return;

    const rect = event.target.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;

    const fruit = fruitTypes[currentFruit.fruitType];
    const minX = config.wallThickness + fruit.radius;
    const maxX = config.width - config.wallThickness - fruit.radius;
    const x = Math.max(minX, Math.min(maxX, mouseX));

    Body.setPosition(currentFruit, { x: x, y: currentFruit.position.y });
}

// クリックで果物を落とす
function handleClick(event) {
    if (!currentFruit || !canDrop || !gameStarted || gameOver) return;

    Body.setStatic(currentFruit, false);
    currentFruit = null;
    canDrop = false;

    setTimeout(() => {
        canDrop = true;
        createCurrentFruit();
    }, 500);
}

// 衝突処理
function handleCollision(event) {
    const pairs = event.pairs;

    for (let pair of pairs) {
        const { bodyA, bodyB } = pair;

        // 両方が果物で同じタイプの場合
        if (bodyA.label === 'fruit' && bodyB.label === 'fruit' &&
            bodyA.fruitType === bodyB.fruitType &&
            bodyA.fruitType < fruitTypes.length - 1) {

            // 合体する果物が静止している果物でない場合のみ
            if (!bodyA.isStatic && !bodyB.isStatic) {
                mergeFruits(bodyA, bodyB);
            }
        }
    }
}

// 果物の合体
function mergeFruits(fruitA, fruitB) {
    const newType = fruitA.fruitType + 1;
    if (newType >= fruitTypes.length) return;

    const newFruit = fruitTypes[newType];

    // 新しい果物の位置（2つの果物の中間）
    const x = (fruitA.position.x + fruitB.position.x) / 2;
    const y = (fruitA.position.y + fruitB.position.y) / 2;

    // 古い果物を削除
    World.remove(world, fruitA);
    World.remove(world, fruitB);

    // 新しい果物を作成
    const merged = Bodies.circle(x, y, newFruit.radius, {
        render: {
            fillStyle: newFruit.color
        },
        fruitType: newType,
        label: 'fruit'
    });

    World.add(world, merged);

    // スコア更新
    score += newFruit.points;
    updateScore();
}

// スコア更新
function updateScore() {
    document.getElementById('score').textContent = score;
}

// ゲームオーバーチェック
function checkGameOver() {
    if (gameOver || !gameStarted) return;

    const fruits = world.bodies.filter(body => body.label === 'fruit' && !body.isStatic);

    for (let fruit of fruits) {
        if (fruit.position.y - fruitTypes[fruit.fruitType].radius < dropLine.position.y) {
            triggerGameOver();
            break;
        }
    }
}

// ゲームオーバー
function triggerGameOver() {
    gameOver = true;
    gameStarted = false;
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOver').classList.remove('hidden');
}

// ゲーム再起動
function restartGame() {
    // ワールドをクリア
    World.clear(world);
    Engine.clear(engine);

    // スコアリセット
    score = 0;
    updateScore();

    // ゲームオーバー画面を非表示
    document.getElementById('gameOver').classList.add('hidden');

    // 再初期化
    createWalls();
    World.add(world, dropLine);
    nextFruitType = getRandomFruitType();
    updateNextFruitPreview();

    // ゲーム開始
    gameStarted = true;
    gameOver = false;
    canDrop = true;
    createCurrentFruit();
}

// ページ読み込み時に初期化
window.addEventListener('load', init);
