// --- 2. 狀態 State ---
let state = {
    mode: 'preset', // 'preset' or 'custom'
    rank: '31',
    isLeader: true,
    levelIndex: 0, // 0-based
    perf: 1.0,
    custom: { base: '', pro: '', sup: '' }
};

// --- 3. 初始化與事件 ---
function init() {
    handleRankChange(false); // 初始渲染不重算
    calculate();
}

function setMode(mode) {
    state.mode = mode;
    // Update Tab UI
    const tabPreset = document.getElementById('tab-preset');
    const tabCustom = document.getElementById('tab-custom');
    const viewPreset = document.getElementById('mode-preset');
    const viewCustom = document.getElementById('mode-custom');

    if (mode === 'preset') {
        tabPreset.className = "flex-1 py-3.5 md:py-4 text-sm font-bold text-blue-700 bg-white shadow-sm transition-all flex justify-center items-center gap-2 border-b-2 border-blue-600";
        tabCustom.className = "flex-1 py-3.5 md:py-4 text-sm font-bold text-slate-500 hover:bg-slate-100 transition-all flex justify-center items-center gap-2 border-b-2 border-transparent";
        viewPreset.classList.remove('hidden');
        viewCustom.classList.add('hidden');
    } else {
        tabCustom.className = "flex-1 py-3.5 md:py-4 text-sm font-bold text-blue-700 bg-white shadow-sm transition-all flex justify-center items-center gap-2 border-b-2 border-blue-600";
        tabPreset.className = "flex-1 py-3.5 md:py-4 text-sm font-bold text-slate-500 hover:bg-slate-100 transition-all flex justify-center items-center gap-2 border-b-2 border-transparent";
        viewCustom.classList.remove('hidden');
        viewPreset.classList.add('hidden');
    }
    calculate();
}

function handleRankChange(resetLevel = true) {
    const rankSelect = document.getElementById('rank-select');
    state.rank = rankSelect.value;
    const info = ranksDB[state.rank];

    // 1. 設定領導職按鈕
    const leaderContainer = document.getElementById('leader-toggle-container');
    if (info.hasLeader) {
        leaderContainer.classList.remove('hidden');
        setLeader(true, false); // 預設切回領導職, 不觸發重算以免重複
    } else {
        leaderContainer.classList.add('hidden');
        setLeader(false, false);
    }

    // 2. 渲染俸級列表
    if (resetLevel) state.levelIndex = 0;
    renderLevelList(info);
    
    calculate();
}

function setLeader(isLeader, triggerCalc = true) {
    state.isLeader = isLeader;
    const btnTrue = document.getElementById('btn-leader-true');
    const btnFalse = document.getElementById('btn-leader-false');

    if (isLeader) {
        btnTrue.className = "py-2.5 px-4 rounded-lg text-sm font-bold transition-all shadow-sm bg-white text-blue-700 border border-blue-100";
        btnFalse.className = "py-2.5 px-4 rounded-lg text-sm font-bold transition-all text-slate-400 hover:text-slate-600";
    } else {
        btnFalse.className = "py-2.5 px-4 rounded-lg text-sm font-bold transition-all shadow-sm bg-slate-700 text-white border border-slate-600";
        btnTrue.className = "py-2.5 px-4 rounded-lg text-sm font-bold transition-all text-slate-400 hover:text-slate-600";
    }
    if (triggerCalc) calculate();
}

function renderLevelList(info) {
    const listContainer = document.getElementById('level-list');
    const badge = document.getElementById('level-count-badge');
    
    badge.innerText = `共 ${info.levels.length} 級`;
    listContainer.innerHTML = '';

    info.levels.forEach((amount, index) => {
        const btn = document.createElement('button');
        const isMax = index === info.levels.length - 1;
        const isSelected = state.levelIndex === index;

        btn.onclick = () => { state.levelIndex = index; renderLevelList(info); calculate(); };
        
        // Tailwind classes string
        let baseClass = "w-full px-4 py-3.5 flex justify-between items-center text-sm transition-all border-b border-slate-50 ";
        if (isSelected) {
            baseClass += "bg-blue-50 text-blue-700 font-bold border-l-4 border-l-blue-600";
        } else {
            baseClass += "text-slate-600 hover:bg-slate-50";
        }
        
        btn.className = baseClass;
        
        let html = `<div class="flex items-center gap-2"><span>第 ${index + 1} 級</span>`;
        if (isMax) {
            html += `<span class="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold">滿級數</span>`;
        }
        html += `</div><span class="font-mono">$${amount.toLocaleString()}</span>`;
        
        btn.innerHTML = html;
        listContainer.appendChild(btn);
    });
}

function setPerf(val) {
    state.perf = val;
    const btn1 = document.getElementById('btn-perf-1');
    const btn05 = document.getElementById('btn-perf-05');

    if (val === 1.0) {
        btn1.className = "p-2.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-800 shadow-sm transition-all flex flex-col items-center justify-center ring-1 ring-blue-200";
        btn05.className = "p-2.5 rounded-xl border border-slate-200 bg-white text-slate-400 hover:bg-slate-50 transition-all flex flex-col items-center justify-center";
    } else {
        btn1.className = "p-2.5 rounded-xl border border-slate-200 bg-white text-slate-400 hover:bg-slate-50 transition-all flex flex-col items-center justify-center";
        btn05.className = "p-2.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-800 shadow-sm transition-all flex flex-col items-center justify-center ring-1 ring-blue-200";
    }
    calculate();
}

// --- 4. 核心計算與UI更新 ---
function calculate() {
    let base = 0, pro = 0, sup = 0;
    let multiplier = state.perf;
    const info = ranksDB[state.rank];
    const maxLevelIndex = info.levels.length - 1;
    const isMax = state.levelIndex === maxLevelIndex;

    // 1. 取得數值
    if (state.mode === 'preset') {
        base = info.levels[state.levelIndex];
        pro = info.pro;
        sup = (state.isLeader && info.hasLeader) ? info.sup : 0;

        // 滿級數邏輯
        const lockedUI = document.getElementById('perf-locked');
        const btnUI = document.getElementById('perf-buttons');
        
        if (isMax) {
            multiplier = 2.0;
            lockedUI.classList.remove('hidden');
            btnUI.classList.add('hidden');
        } else {
            lockedUI.classList.add('hidden');
            btnUI.classList.remove('hidden');
        }

    } else {
        // 自訂模式
        base = parseFloat(document.getElementById('input-base').value) || 0;
        pro = parseFloat(document.getElementById('input-pro').value) || 0;
        sup = parseFloat(document.getElementById('input-sup').value) || 0;
        
        // 自訂模式下隱藏滿級數鎖定，顯示一般按鈕
        document.getElementById('perf-locked').classList.add('hidden');
        document.getElementById('perf-buttons').classList.remove('hidden');
    }

    // 2. 計算
    const monthly = base + pro + sup;
    const yearBonus = Math.round(monthly * 1.5);
    const perfBonus = Math.round(monthly * multiplier);
    const total = yearBonus + perfBonus;

    // 3. 更新 UI
    document.getElementById('res-monthly').innerText = monthly.toLocaleString();
    document.getElementById('res-total').innerText = total.toLocaleString();
    document.getElementById('res-year').innerText = `$${yearBonus.toLocaleString()}`;
    document.getElementById('res-perf').innerText = `$${perfBonus.toLocaleString()}`;
    
    // 更新考績標籤
    let perfText = `考績 (${multiplier})`;
    if (multiplier === 2.0) perfText = "考績 (2.0)";
    document.getElementById('label-perf').innerText = perfText;
}

// DOM 載入完成再初始化，避免抓不到元素
document.addEventListener('DOMContentLoaded', init);
