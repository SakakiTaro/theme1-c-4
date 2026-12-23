// ヨマセル：動き（app.js）
// 「読んだつもり・見落とし」をゼロにするための全機能統合版

const input = document.getElementById("mitene-input");
const urgentInput = document.getElementById("urgent-input");
const button = document.getElementById("mitene-button");
const list = document.getElementById("mitene-list");

const nameInput = document.getElementById("name-input");
const nameMessage = document.getElementById("name-message");
const quickNameButtons = document.getElementById("quick-name-buttons");
const unreadCounter = document.getElementById("unread-counter");

const staffAddInput = document.getElementById("staff-add-input");
const staffAddButton = document.getElementById("staff-add-button");
const staffTagList = document.getElementById("staff-tag-list");

const UNDERSTOOD = "理解した";
const NOT_UNDERSTOOD = "理解してない";

const STORAGE_KEY = "sharedItemsV3";
const STAFF_STORAGE_KEY = "yomaseruStaffList";
const USER_NAME_KEY = "yomaseruCurrentUser";

let items = loadItems();
let staffList = loadStaff();

// 起動時に前回の自分の名前を復元
nameInput.value = localStorage.getItem(USER_NAME_KEY) || "";

function createItem(text, isUrgent = false) {
    return {
        id: Date.now() + Math.random(),
        text: text,
        isUrgent: isUrgent,
        answers: [] // [{ name: "田中", answer: "理解した", note: "" }]
    };
}

function loadItems() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) return JSON.parse(saved);

        // V2 からのデータ引き継ぎ
        const v2 = JSON.parse(localStorage.getItem("sharedItemsV2") || "[]");
        return v2.map((old) => ({
            id: Date.now() + Math.random(),
            text: old.text,
            isUrgent: false,
            answers: old.answers || []
        }));
    } catch {
        return [];
    }
}

function saveItems() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function loadStaff() {
    try {
        return JSON.parse(localStorage.getItem(STAFF_STORAGE_KEY) || "[]");
    } catch {
        return [];
    }
}

function saveStaff() {
    localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(staffList));
}

// スタッフ名簿とクイック選択ボタンの描画
function renderStaffUI() {
    staffTagList.innerHTML = "";
    quickNameButtons.innerHTML = "";

    const currentName = nameInput.value.trim();

    staffList.forEach((staffName, index) => {
        // 設定内の削除可能タグ
        const tag = document.createElement("li");
        tag.className = "staff-tag";
        tag.textContent = staffName;

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.textContent = "×";
        delBtn.ariaLabel = `${staffName}を削除`;
        delBtn.addEventListener("click", () => {
            staffList.splice(index, 1);
            saveStaff();
            renderStaffUI();
            showItems();
        });
        tag.appendChild(delBtn);
        staffTagList.appendChild(tag);

        // 名前欄の上のワンタップ切り替えボタン
        const quickBtn = document.createElement("button");
        quickBtn.type = "button";
        quickBtn.className = "quick-name-btn";
        quickBtn.textContent = staffName;
        if (staffName === currentName) {
            quickBtn.classList.add("is-active");
        }
        quickBtn.addEventListener("click", () => {
            nameInput.value = staffName;
            localStorage.setItem(USER_NAME_KEY, staffName);
            nameMessage.textContent = "";
            renderStaffUI();
            showItems();
        });
        quickNameButtons.appendChild(quickBtn);
    });
}

// 回答を記録する
function answerItem(item, answer, note = "") {
    const name = nameInput.value.trim();
    if (name === "") {
        nameMessage.textContent = "先に名前を入力または選択してください。";
        nameInput.focus();
        return;
    }

    const previous = item.answers.find((entry) => entry.name === name);
    if (previous) {
        previous.answer = answer;
        if (note !== undefined) previous.note = note;
    } else {
        item.answers.push({ name: name, answer: answer, note: note });
    }

    saveItems();
    showItems();
}

// 【重要キーワード】を安全にボタン要素へ変換して段落に流し込む
function appendFormattedParagraph(container, paragraphText, onKeywordReveal) {
    // 【...】にマッチする部分で分割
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
                onKeywordReveal();
            });
            container.appendChild(maskBtn);
        } else {
            container.appendChild(document.createTextNode(part));
        }
    });
}

// 一覧の描画
function showItems(newlyAddedId = null) {
    list.innerHTML = "";
    const currentName = nameInput.value.trim();

    // 未読アイテム件数の表示
    if (currentName !== "" && items.length > 0) {
        const unreadCount = items.filter(
            (item) => !item.answers.some((a) => a.name === currentName)
        ).length;
        unreadCounter.textContent =
            unreadCount > 0
                ? `${currentName}さんの未確認が ${unreadCount} 件あります（上に表示中）`
                : `${currentName}さんはすべて確認済みです！`;
    } else {
        unreadCounter.textContent = "";
    }

    // 選択中の人が「未回答」のものを一番上に並べる（見落とし防止）
    const indexedItems = items.map((item, idx) => ({ item, originalIndex: idx }));
    if (currentName !== "") {
        indexedItems.sort((a, b) => {
            const aAnswered = a.item.answers.some((e) => e.name === currentName);
            const bAnswered = b.item.answers.some((e) => e.name === currentName);
            if (aAnswered === bAnswered) return 0;
            return aAnswered ? 1 : -1;
        });
    }

    indexedItems.forEach(({ item, originalIndex }) => {
        const userEntry = item.answers.find((e) => e.name === currentName);
        const isUnreadForUser = currentName !== "" && !userEntry;

        const listItem = document.createElement("li");
        if (isUnreadForUser) listItem.classList.add("is-unread");
        if (item.isUrgent) listItem.classList.add("is-urgent");
        if (item.id === newlyAddedId) listItem.classList.add("is-new");

        // 1. カード上部（番号・ステータスバッジ・削除ボタン）
        const header = document.createElement("div");
        header.className = "card-header";

        const badges = document.createElement("div");
        badges.className = "badge-group";

        const numBadge = document.createElement("span");
        numBadge.className = "badge badge-num";
        numBadge.textContent = `#${originalIndex + 1}`;
        badges.appendChild(numBadge);

        if (item.isUrgent) {
            const urgentBadge = document.createElement("span");
            urgentBadge.className = "badge badge-urgent";
            urgentBadge.textContent = "必読・緊急";
            badges.appendChild(urgentBadge);
        }

        if (currentName !== "") {
            const statusBadge = document.createElement("span");
            statusBadge.className = isUnreadForUser
                ? "badge badge-unread"
                : "badge badge-done";
            statusBadge.textContent = isUnreadForUser
                ? "未確認"
                : `確認済（${userEntry.answer}）`;
            badges.appendChild(statusBadge);
        }

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "削除";
        deleteBtn.addEventListener("click", () => {
            items.splice(originalIndex, 1);
            saveItems();
            showItems();
        });

        header.append(badges, deleteBtn);

        // 2. 読了進捗バー
        const progressWrap = document.createElement("div");
        progressWrap.className = "read-progress";
        const progressBar = document.createElement("div");
        progressBar.className = "read-progress-bar";
        progressWrap.appendChild(progressBar);

        // 3. 本文エリア（空行ごとに段落分割＋指差しチェックボックス＋キーワード伏せ字）
        const bodyBox = document.createElement("div");
        bodyBox.className = "item-body";

        const paragraphs = item.text.split(/\n\s*\n/).filter((p) => p.trim() !== "");
        const checkboxes = [];
        const keywordButtons = [];

        paragraphs.forEach((pText) => {
            const row = document.createElement("div");
            row.className = "paragraph-row";

            // 段落が2つ以上ある場合のみ、段落ごとの確認チェックを付ける
            let checkbox = null;
            if (paragraphs.length >= 2) {
                checkbox = document.createElement("input");
                checkbox.type = "checkbox";
                checkbox.className = "paragraph-check";
                checkbox.ariaLabel = "この段落を確認した";
                // すでに回答済みの人は最初からチェック済みにしておく
                if (userEntry) {
                    checkbox.checked = true;
                    row.classList.add("is-checked");
                }
                checkboxes.push(checkbox);
                row.appendChild(checkbox);
            }

            const pEl = document.createElement("p");
            pEl.className = "paragraph-text";
            appendFormattedParagraph(pEl, pText, () => updateLockState());

            // 生成された伏せ字ボタンを収集
            pEl.querySelectorAll(".keyword-mask").forEach((btn) => {
                if (userEntry) {
                    // 既読者は伏せ字を開いた状態にする
                    btn.click();
                } else {
                    keywordButtons.push(btn);
                }
            });

            if (checkbox) {
                checkbox.addEventListener("change", () => {
                    row.classList.toggle("is-checked", checkbox.checked);
                    updateLockState();
                });
            }

            row.appendChild(pEl);
            bodyBox.appendChild(row);
        });

        // 4. ロック状態案内＆回答ボタン
        const lockStatus = document.createElement("p");
        lockStatus.className = "lock-status";

        const actionDiv = document.createElement("div");
        actionDiv.className = "action-buttons";

        const understoodBtn = document.createElement("button");
        understoodBtn.type = "button";
        understoodBtn.className = "answer-btn";
        understoodBtn.textContent = UNDERSTOOD;
        understoodBtn.setAttribute(
            "aria-pressed",
            String(userEntry?.answer === UNDERSTOOD)
        );
        understoodBtn.addEventListener("click", () => answerItem(item, UNDERSTOOD));

        const notUnderstoodBtn = document.createElement("button");
        notUnderstoodBtn.type = "button";
        notUnderstoodBtn.className = "answer-btn";
        notUnderstoodBtn.textContent = NOT_UNDERSTOOD;
        notUnderstoodBtn.setAttribute(
            "aria-pressed",
            String(userEntry?.answer === NOT_UNDERSTOOD)
        );
        notUnderstoodBtn.addEventListener("click", () =>
            answerItem(item, NOT_UNDERSTOOD, userEntry?.note || "")
        );

        actionDiv.append(understoodBtn, notUnderstoodBtn);

        // 「理解してない」を選んでいる場合、質問メモ欄を表示
        let questionBox = null;
        if (userEntry?.answer === NOT_UNDERSTOOD) {
            questionBox = document.createElement("div");
            questionBox.className = "question-box";

            const qInput = document.createElement("input");
            qInput.type = "text";
            qInput.className = "question-input";
            qInput.placeholder = "どこが分かりにくいですか？（任意）";
            qInput.value = userEntry.note || "";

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

        const pOk = document.createElement("p");
        pOk.textContent = `${UNDERSTOOD}（${understoodNames.length}人）：${understoodNames.join("、") || "まだいません"}`;

        const pNg = document.createElement("p");
        pNg.textContent = `${NOT_UNDERSTOOD}（${notUnderstoodList.length}人）：${notUnderstoodList.join("、") || "なし"}`;

        summaryBox.append(pOk, pNg);

        // スタッフ名簿がある場合、未確認者を表示
        if (staffList.length > 0) {
            const answeredSet = new Set(item.answers.map((e) => e.name));
            const unconfirmed = staffList.filter((s) => !answeredSet.has(s));
            const pUnconfirmed = document.createElement("p");
            pUnconfirmed.className = "unconfirmed-text";
            pUnconfirmed.textContent =
                unconfirmed.length > 0
                    ? `未確認（${unconfirmed.length}人）：${unconfirmed.join("、")}`
                    : "全員確認完了！";
            summaryBox.appendChild(pUnconfirmed);
        }

        // カードに組み立て
        listItem.append(header, progressWrap, bodyBox, lockStatus, actionDiv);
        if (questionBox) listItem.appendChild(questionBox);
        listItem.appendChild(summaryBox);
        list.appendChild(listItem);

        // --- 読了判定ロジック（スクロール ＋ タイマー ＋ 段落チェック ＋ キーワード） ---
        // 文字数に応じた最低閲覧秒数（60文字ごとに1秒、最小0秒・最大8秒）
        const requiredSeconds = userEntry
            ? 0
            : Math.min(8, Math.floor(item.text.length / 60));
        let remainingSeconds = requiredSeconds;
        let isScrolledBottom = false;

        const updateLockState = () => {
            // スクロール到達判定（余裕4px）
            if (bodyBox.scrollHeight - bodyBox.scrollTop <= bodyBox.clientHeight + 4) {
                isScrolledBottom = true;
            }

            const uncheckedCount = checkboxes.filter((cb) => !cb.checked).length;
            const unrevealedCount = keywordButtons.filter(
                (btn) => btn.dataset.revealed !== "true"
            ).length;

            // 進捗バーの割合計算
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

            // 残っている条件を案内文にまとめる
            const conditions = [];
            if (!isScrolledBottom) conditions.push("一番下までスクロール");
            if (remainingSeconds > 0) conditions.push(`あと${remainingSeconds}秒じっくり読む`);
            if (uncheckedCount > 0) conditions.push(`段落チェック（残り${uncheckedCount}個）`);
            if (unrevealedCount > 0) conditions.push(`赤枠の重要語句タップ（残り${unrevealedCount}個）`);

            if (conditions.length === 0) {
                understoodBtn.disabled = false;
                notUnderstoodBtn.disabled = false;
                lockStatus.textContent = "";
            } else {
                understoodBtn.disabled = true;
                notUnderstoodBtn.disabled = true;
                lockStatus.textContent = `ロック解除条件：${conditions.join(" ／ ")}`;
            }
        };

        // スクロール監視
        bodyBox.addEventListener("scroll", updateLockState);

        // タイマー監視
        if (remainingSeconds > 0) {
            const timerId = setInterval(() => {
                // 画面から消えていたらタイマー停止
                if (!document.body.contains(listItem)) {
                    clearInterval(timerId);
                    return;
                }
                remainingSeconds -= 1;
                updateLockState();
                if (remainingSeconds <= 0) {
                    clearInterval(timerId);
                }
            }, 1000);
        }

        // 初期判定を実行
        updateLockState();
    });
}

// 共有事項の登録
button.addEventListener("click", () => {
    const sharedItem = input.value.trim();
    if (sharedItem === "") return;

    const newItem = createItem(sharedItem, urgentInput.checked);
    items.push(newItem);
    saveItems();
    showItems(newItem.id);

    input.value = "";
    urgentInput.checked = false;
});

// スタッフ追加
staffAddButton.addEventListener("click", () => {
    const newStaff = staffAddInput.value.trim();
    if (newStaff === "" || staffList.includes(newStaff)) return;

    staffList.push(newStaff);
    saveStaff();
    staffAddInput.value = "";
    renderStaffUI();
    showItems();
});

// 名前の直接入力
nameInput.addEventListener("input", () => {
    nameMessage.textContent = "";
    localStorage.setItem(USER_NAME_KEY, nameInput.value);
    renderStaffUI();
    showItems();
});

// 初期表示
renderStaffUI();
showItems();