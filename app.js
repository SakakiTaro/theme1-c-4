// ヨマセル：動き（app.js）
// 流れ：名前を入れる → 月ごとの一覧を見る → 読了条件をクリアして回答する

const nameScreen = document.getElementById("name-screen");
const nameForm = document.getElementById("name-form");
const nameInput = document.getElementById("name-input");
const nameMessage = document.getElementById("name-message");
const quickNameButtons = document.getElementById("quick-name-buttons");

const staffAddInput = document.getElementById("staff-add-input");
const staffAddButton = document.getElementById("staff-add-button");
const staffTagList = document.getElementById("staff-tag-list");

const mainScreen = document.getElementById("main-screen");
const changeNameButton = document.getElementById("change-name-button");
const monthTabs = document.getElementById("month-tabs");
const input = document.getElementById("mitene-input");
const urgentInput = document.getElementById("urgent-input");
const button = document.getElementById("mitene-button");
const message = document.getElementById("mitene-message");
const list = document.getElementById("mitene-list");

const UNDERSTOOD = "理解した";
const NOT_UNDERSTOOD = "理解してない";
const DELETE_PASSWORD = "mitaka";

const STORAGE_KEY = "sharedItemsV2";
const NAME_KEY = "yomaseruName";
const STAFF_KEY = "yomaseruStaffList";
const NO_DATE = "";

const items = loadItems();
let staffList = loadStaff();
let userName = "";
let selectedMonth = toMonth(new Date());

// 最後まで読み終わった共有事項（描画し直しても再スクロール不要にするため記憶）
const readItems = new Set();

function createItem(text, isUrgent = false) {
    return {
        text: text,
        isUrgent: isUrgent,
        answers: [],
        createdAt: new Date().toISOString()
    };
}

function loadItems() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) return JSON.parse(saved);
        const oldItems = JSON.parse(localStorage.getItem("sharedItems") || "[]");
        return oldItems.map((text) => ({ text: text, isUrgent: false, answers: [] }));
    } catch {
        return [];
    }
}

function saveItems() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function loadStaff() {
    try {
        return JSON.parse(localStorage.getItem(STAFF_KEY) || "[]");
    } catch {
        return [];
    }
}

function saveStaff() {
    localStorage.setItem(STAFF_KEY, JSON.stringify(staffList));
}

function toMonth(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthOf(item) {
    return item.createdAt ? toMonth(new Date(item.createdAt)) : NO_DATE;
}

function getMyEntry(item) {
    return item.answers.find((answer) => answer.name === userName);
}

function myAnswer(item) {
    const entry = getMyEntry(item);
    return entry ? entry.answer : "";
}

// ---- スタッフ名簿UI ----

function renderStaffUI() {
    staffTagList.innerHTML = "";
    quickNameButtons.innerHTML = "";
    const currentInputName = nameInput.value.trim();

    staffList.forEach((staffName, index) => {
        // 設定内の削除タグ
        const tag = document.createElement("li");
        tag.className = "staff-tag";
        tag.textContent = staffName;

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.textContent = "×";
        delBtn.setAttribute("aria-label", `${staffName}を削除`);
        delBtn.addEventListener("click", () => {
            staffList.splice(index, 1);
            saveStaff();
            renderStaffUI();
        });
        tag.appendChild(delBtn);
        staffTagList.appendChild(tag);

        // ワンタップ名前選択ボタン
        const quickBtn = document.createElement("button");
        quickBtn.type = "button";
        quickBtn.className = "quick-name-btn";
        quickBtn.textContent = staffName;
        if (staffName === currentInputName) {
            quickBtn.classList.add("is-active");
        }
        quickBtn.addEventListener("click", () => {
            nameInput.value = staffName;
            nameMessage.textContent = "";
            renderStaffUI();
        });
        quickNameButtons.appendChild(quickBtn);
    });
}

staffAddButton.addEventListener("click", () => {
    const newStaff = staffAddInput.value.trim();
    if (newStaff === "" || staffList.includes(newStaff)) return;
    staffList.push(newStaff);
    saveStaff();
    staffAddInput.value = "";
    renderStaffUI();
});

// ---- 名前の画面 ----

nameForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = nameInput.value.trim();
    if (name === "") {
        nameMessage.textContent = "名前を入力してください。";
        nameInput.focus();
        return;
    }
    if (name !== userName) {
        readItems.clear();
    }
    userName = name;
    localStorage.setItem(NAME_KEY, name);
    changeNameButton.textContent = `${name} 変更`;
    message.textContent = "";
    nameScreen.hidden = true;
    mainScreen.hidden = false;
    window.scrollTo(0, 0);
    showItems();
});

nameInput.addEventListener("input", () => {
    nameMessage.textContent = "";
    renderStaffUI();
});

changeNameButton.addEventListener("click", () => {
    mainScreen.hidden = true;
    nameScreen.hidden = false;
    renderStaffUI();
    nameInput.focus();
});

// ---- 月のタブ ----

function showTabs() {
    const months = new Set(items.map(monthOf));
    months.add(toMonth(new Date()));
    const sorted = [...months].sort().reverse();

    monthTabs.innerHTML = "";
    sorted.forEach((month) => {
        const tab = document.createElement("button");
        tab.type = "button";
        tab.setAttribute("aria-pressed", String(month === selectedMonth));

        if (month === NO_DATE) {
            tab.textContent = "日付なし";
        } else {
            const [year, number] = month.split("-");
            const big = document.createElement("b");
            big.textContent = String(Number(number));
            const isThisYear = Number(year) === new Date().getFullYear();
            tab.append(isThisYear ? "" : `${year}年`, big, "月");
        }

        const count = items.filter(
            (item) => monthOf(item) === month && myAnswer(item) === ""
        ).length;
        if (count > 0) {
            const badge = document.createElement("span");
            badge.className = "badge";
            badge.textContent = String(count);
            badge.setAttribute("aria-label", `未回答${count}件`);
            tab.append(badge);
        }

        tab.addEventListener("click", () => {
            selectedMonth = month;
            message.textContent = "";
            showItems();
        });
        monthTabs.appendChild(tab);
    });
}

// ---- 共有事項の一覧 ----

function answerItem(item, answer, note) {
    const previous = getMyEntry(item);
    if (previous) {
        previous.answer = answer;
        if (note !== undefined) previous.note = note;
    } else {
        item.answers.push({ name: userName, answer: answer, note: note || "" });
    }
    saveItems();
    showItems();
}

function createAnswerButton(item, answer) {
    const answerButton = document.createElement("button");
    answerButton.type = "button";
    answerButton.className = "answer-btn";
    answerButton.textContent = answer;
    answerButton.setAttribute("aria-pressed", String(myAnswer(item) === answer));
    answerButton.addEventListener("click", () => {
        const currentNote = getMyEntry(item)?.note || "";
        answerItem(item, answer, answer === NOT_UNDERSTOOD ? currentNote : "");
    });
    return answerButton;
}

function createText(className, text) {
    const element = document.createElement("p");
    element.className = className;
    element.textContent = text;
    return element;
}

// 【重要語句】を安全なタップ確認ボタンに変換
function appendFormattedParagraph(container, paragraphText, onReveal) {
    const parts = paragraphText.split(/(【[^】]+】)/g);
    parts.forEach((part) => {
        if (part.startsWith("【") && part.endsWith("】") && part.length > 2) {
            const word = part.slice(1, -1);
            const maskBtn = document.createElement("button");
            maskBtn.type = "button";
            maskBtn.className = "keyword-mask";
            maskBtn.textContent = "タップで確認";
            maskBtn.dataset.revealed = "false";

            maskBtn.addEventListener("click", () => {
                if (maskBtn.dataset.revealed === "true") return;
                maskBtn.dataset.revealed = "true";
                maskBtn.textContent = `【${word}】`;
                maskBtn.classList.add("is-revealed");
                onReveal();
            });
            container.appendChild(maskBtn);
        } else {
            container.appendChild(document.createTextNode(part));
        }
    });
}

function createCard(item) {
    const card = document.createElement("li");
    const myEntry = getMyEntry(item);
    const answered = Boolean(myEntry);
    const alreadyRead = answered || readItems.has(item);

    card.classList.toggle("is-unanswered", !answered);
    if (item.isUrgent) card.classList.add("is-urgent");

    // 1. カード上部（日付・緊急タグ・状態・削除ボタン）
    const date = item.createdAt ? new Date(item.createdAt) : null;
    const info = document.createElement("div");
    info.className = "item-info";

    const infoLeft = document.createElement("div");
    infoLeft.className = "info-left";
    if (date) {
        infoLeft.appendChild(createText("", `${date.getMonth() + 1}/${date.getDate()}`));
    }
    if (item.isUrgent) {
        const urgentTag = document.createElement("span");
        urgentTag.className = "urgent-tag";
        urgentTag.textContent = "必読・緊急";
        infoLeft.appendChild(urgentTag);
    }

    const infoRight = document.createElement("div");
    infoRight.className = "info-right";
    infoRight.appendChild(createText("item-state", answered ? "回答済み" : "未回答"));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "削除";
   deleteBtn.addEventListener("click", () => {
    const password = prompt("削除用パスワードを入力してください。");

    if (password === null) {
        return;
    }

    if (password !== DELETE_PASSWORD) {
        alert("パスワードが違います。");
        return;
    }

    if (!confirm("この共有事項を本当に削除しますか？")) {
        return;
    }

    const idx = items.indexOf(item);
    if (idx !== -1) {
        items.splice(idx, 1);
        saveItems();
        showItems();
    }
});
    infoRight.appendChild(deleteBtn);

    info.append(infoLeft, infoRight);

    // 2. 読了進捗バー
    const progressWrap = document.createElement("div");
    progressWrap.className = "read-progress";
    const progressBar = document.createElement("div");
    progressBar.className = "read-progress-bar";
    progressWrap.appendChild(progressBar);

    // 3. 本文エリア（空行ごとの段落チェック ＋ 【】重要語句タップ ＋ スクロール枠）
    const bodyBox = document.createElement("div");
    bodyBox.className = "item-body";

    const paragraphs = item.text.split(/\n\s*\n/).filter((p) => p.trim() !== "");
    const checkboxes = [];
    const keywordButtons = [];

    paragraphs.forEach((pText) => {
        const row = document.createElement("div");
        row.className = "paragraph-row";

        let checkbox = null;
        if (paragraphs.length >= 2) {
            checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.className = "paragraph-check";
            checkbox.setAttribute("aria-label", "この段落を確認した");
            if (alreadyRead) {
                checkbox.checked = true;
                row.classList.add("is-checked");
            }
            checkboxes.push(checkbox);
            row.appendChild(checkbox);
        }

        const pEl = document.createElement("p");
        pEl.className = "paragraph-text";
        appendFormattedParagraph(pEl, pText, () => updateLock());

        pEl.querySelectorAll(".keyword-mask").forEach((btn) => {
            if (alreadyRead) {
                btn.click();
            } else {
                keywordButtons.push(btn);
            }
        });

        if (checkbox) {
            checkbox.addEventListener("change", () => {
                row.classList.toggle("is-checked", checkbox.checked);
                updateLock();
            });
        }

        row.appendChild(pEl);
        bodyBox.appendChild(row);
    });

    // 4. ロック解除案内＆回答ボタン
    const hint = createText("scroll-hint", "");
    const actionDiv = document.createElement("div");
    actionDiv.className = "action-buttons";
    const buttons = [UNDERSTOOD, NOT_UNDERSTOOD].map((answer) => createAnswerButton(item, answer));
    actionDiv.append(...buttons);

    // 「理解してない」選択時の質問メモ欄
    let questionBox = null;
    if (myEntry?.answer === NOT_UNDERSTOOD) {
        questionBox = document.createElement("div");
        questionBox.className = "question-box";

        const qInput = document.createElement("input");
        qInput.type = "text";
        qInput.className = "question-input";
        qInput.placeholder = "どこが分かりにくいですか？（任意）";
        qInput.value = myEntry.note || "";

        const qSave = document.createElement("button");
        qSave.type = "button";
        qSave.className = "question-save-btn";
        qSave.textContent = "メモ保存";
        qSave.addEventListener("click", () =>
            answerItem(item, NOT_UNDERSTOOD, qInput.value.trim())
        );

        questionBox.append(qInput, qSave);
    }

    // 5. 集計＆未確認者リスト
    const summaryBox = document.createElement("div");
    summaryBox.className = "summary-box";

    const understoodNames = item.answers
        .filter((e) => e.answer === UNDERSTOOD)
        .map((e) => e.name);
    const notUnderstoodList = item.answers
        .filter((e) => e.answer === NOT_UNDERSTOOD)
        .map((e) => (e.note ? `${e.name}（${e.note}）` : e.name));

    summaryBox.append(
        createText("answer-summary", `${UNDERSTOOD}（${understoodNames.length}人）：${understoodNames.join("、") || "まだいません"}`),
        createText("answer-summary", `${NOT_UNDERSTOOD}（${notUnderstoodList.length}人）：${notUnderstoodList.join("、") || "なし"}`)
    );

    if (staffList.length > 0) {
        const answeredSet = new Set(item.answers.map((e) => e.name));
        const unconfirmed = staffList.filter((s) => !answeredSet.has(s));
        summaryBox.appendChild(
            createText(
                "unconfirmed-summary",
                unconfirmed.length > 0
                    ? `未確認（${unconfirmed.length}人）：${unconfirmed.join("、")}`
                    : "全員確認完了！"
            )
        );
    }

    card.append(info, progressWrap, bodyBox, hint, actionDiv);
    if (questionBox) card.appendChild(questionBox);
    card.appendChild(summaryBox);
    list.appendChild(card);

    // --- 読了ロック判定（スクロール ＋ タイマー ＋ 段落チェック ＋ 重要語句タップ） ---
    const requiredSeconds = alreadyRead ? 0 : Math.min(8, Math.floor(item.text.length / 60));
    let remainingSeconds = requiredSeconds;
    let isScrolledBottom = alreadyRead;

    const updateLock = () => {
        if (bodyBox.scrollHeight - bodyBox.scrollTop <= bodyBox.clientHeight + 4) {
            isScrolledBottom = true;
        }

        const uncheckedCount = checkboxes.filter((cb) => !cb.checked).length;
        const unrevealedCount = keywordButtons.filter(
            (btn) => btn.dataset.revealed !== "true"
        ).length;

        const totalSteps =
            1 +
            (requiredSeconds > 0 ? 1 : 0) +
            checkboxes.length +
            keywordButtons.length;
        const doneSteps =
            (isScrolledBottom ? 1 : 0) +
            (requiredSeconds > 0 && remainingSeconds <= 0 ? 1 : 0) +
            (checkboxes.length - uncheckedCount) +
            (keywordButtons.length - unrevealedCount);

        progressBar.style.width = `${Math.round((doneSteps / totalSteps) * 100)}%`;

        const conditions = [];
        if (!isScrolledBottom) conditions.push("一番下までスクロール");
        if (remainingSeconds > 0) conditions.push(`あと${remainingSeconds}秒じっくり読む`);
        if (uncheckedCount > 0) conditions.push(`段落チェック（残り${uncheckedCount}個）`);
        if (unrevealedCount > 0) conditions.push(`赤枠の重要語句タップ（残り${unrevealedCount}個）`);

        if (conditions.length === 0 || readItems.has(item)) {
            readItems.add(item);
            progressBar.style.width = "100%";
            buttons.forEach((btn) => { btn.disabled = false; });
            hint.textContent = "";
        } else {
            buttons.forEach((btn) => { btn.disabled = true; });
            hint.textContent = `ロック解除条件：${conditions.join(" ／ ")}`;
        }
    };

    bodyBox.addEventListener("scroll", updateLock);

    if (remainingSeconds > 0) {
        const timerId = setInterval(() => {
            if (!document.body.contains(card)) {
                clearInterval(timerId);
                return;
            }
            remainingSeconds -= 1;
            updateLock();
            if (remainingSeconds <= 0) {
                clearInterval(timerId);
            }
        }, 1000);
    }

    updateLock();
}

function showItems() {
    showTabs();
    list.innerHTML = "";

    // 選んだ月の共有事項を取り出し、「未回答を上に・新しい順」に並べる
    const monthItems = items
        .filter((item) => monthOf(item) === selectedMonth)
        .reverse();

    monthItems.sort((a, b) => {
        const aAnswered = myAnswer(a) !== "";
        const bAnswered = myAnswer(b) !== "";
        if (aAnswered === bAnswered) return 0;
        return aAnswered ? 1 : -1;
    });

    monthItems.forEach(createCard);
}

button.addEventListener("click", () => {
    const sharedItem = input.value.trim();
    if (sharedItem === "") {
        message.textContent = "共有事項を入力してください。";
        return;
    }
    const newItem = createItem(sharedItem, urgentInput.checked);
    items.push(newItem);
    saveItems();
    selectedMonth = toMonth(new Date());
    showItems();

    // 追加されたカードを探してアニメーションを付ける
    const cards = [...list.children];
    const targetCard = cards[0];
    if (targetCard) targetCard.classList.add("is-new");

    input.value = "";
    urgentInput.checked = false;
    message.textContent = "登録しました。下の一覧に表示されています。";
});

// 初期表示
nameInput.value = localStorage.getItem(NAME_KEY) || "";
renderStaffUI();