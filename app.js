// ヨマセル：動き（app.js）
// 流れ：名前を入れる → 月ごとの一覧を見る → 登録・回答する
// データ（items）を変える → 保存する → 画面を描き直す

const nameScreen = document.getElementById("name-screen");
const nameForm = document.getElementById("name-form");
const nameInput = document.getElementById("name-input");
const nameMessage = document.getElementById("name-message");
const mainScreen = document.getElementById("main-screen");
const changeNameButton = document.getElementById("change-name-button");
const monthTabs = document.getElementById("month-tabs");
const input = document.getElementById("mitene-input");
const button = document.getElementById("mitene-button");
const message = document.getElementById("mitene-message");
const list = document.getElementById("mitene-list");

// 答えの種類。同じ文字を何度も書くと打ち間違えやすいので、1か所にまとめる
const UNDERSTOOD = "理解した";
const NOT_UNDERSTOOD = "理解してない";

// 保存先の名前
const STORAGE_KEY = "sharedItemsV2";
const NAME_KEY = "yomaseruName";

// 日付を記録していなかったころの共有事項を入れるタブ
const NO_DATE = "";

const items = loadItems();
let userName = "";
let selectedMonth = toMonth(new Date());

// 最後まで読み終わった共有事項。描き直しても、もう一度スクロールしなくてよいように覚えておく
const readItems = new Set();

// 共有事項1件分のデータを作る。createdAt（登録した日時）で月に分ける
function createItem(text) {
    return { text: text, answers: [], createdAt: new Date().toISOString() };
}

function loadItems() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        return JSON.parse(saved);
    }
    // 初回だけ、以前の形式（文章だけの配列）を引き継ぐ。日付は記録がないので付けない
    const oldItems = JSON.parse(localStorage.getItem("sharedItems") || "[]");
    return oldItems.map((text) => ({ text: text, answers: [] }));
}

// 注意：保存先はこのブラウザの中だけ。他の人の端末とは共有されない
function saveItems() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

// 日付を "2026-12" の形にする。この形なら、文字のまま並べ替えても月の順になる
function toMonth(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthOf(item) {
    return item.createdAt ? toMonth(new Date(item.createdAt)) : NO_DATE;
}

function myAnswer(item) {
    const entry = item.answers.find((answer) => answer.name === userName);
    return entry ? entry.answer : "";
}

// ---- 名前の画面 ----

nameForm.addEventListener("submit", (event) => {
    event.preventDefault(); // ページが読み込み直されるのを止める
    const name = nameInput.value.trim();
    if (name === "") {
        nameMessage.textContent = "名前を入力してください。";
        nameInput.focus();
        return;
    }
    // 人が変わったら、「読み終わった」の記録もやり直す
    if (name !== userName) {
        readItems.clear();
    }
    userName = name;
    localStorage.setItem(NAME_KEY, name);
    changeNameButton.textContent = `${name}　変更`;
    message.textContent = "";
    nameScreen.hidden = true;
    mainScreen.hidden = false;
    window.scrollTo(0, 0);
    showItems();
});

nameInput.addEventListener("input", () => {
    nameMessage.textContent = "";
});

changeNameButton.addEventListener("click", () => {
    mainScreen.hidden = true;
    nameScreen.hidden = false;
    nameInput.focus();
});

// ---- 月のタブ ----

function showTabs() {
    // 共有事項がある月と、今月を並べる。新しい月が左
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

        // まだ答えていない件数。0件なら出さない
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
        monthTabs.append(tab);
    });
}

// ---- 共有事項の一覧 ----

function answerItem(item, answer) {
    // 同じ人が答え直したら上書きする（1人が2回数えられるのを防ぐ）
    const previous = item.answers.find((entry) => entry.name === userName);
    if (previous) {
        previous.answer = answer;
    } else {
        item.answers.push({ name: userName, answer: answer });
    }
    saveItems();
    showItems();
}

function createAnswerButton(item, answer) {
    const answerButton = document.createElement("button");
    answerButton.type = "button";
    answerButton.textContent = answer;
    // 自分が選んだ答えに印を付ける（色は style.css で付ける）
    answerButton.setAttribute("aria-pressed", String(myAnswer(item) === answer));
    answerButton.addEventListener("click", () => answerItem(item, answer));
    return answerButton;
}

// 「理解した（2人）：さくら、けん」のような1行を作る
function createAnswerSummary(item, answer) {
    const names = item.answers
        .filter((entry) => entry.answer === answer)
        .map((entry) => entry.name);
    return createText("answer-summary", `${answer}（${names.length}人）：${names.join("、") || "まだいません"}`);
}

// 文章は innerHTML ではなく textContent で入れる。悪意のあるコードを書かれても実行されない
function createText(className, text) {
    const element = document.createElement("p");
    element.className = className;
    element.textContent = text;
    return element;
}

function createCard(item) {
    const card = document.createElement("li");
    const answered = myAnswer(item) !== "";
    card.classList.toggle("is-unanswered", !answered);

    const date = item.createdAt ? new Date(item.createdAt) : null;
    const info = document.createElement("div");
    info.className = "item-info";
    info.append(
        createText("", date ? `${date.getMonth() + 1}/${date.getDate()}` : ""),
        createText("item-state", answered ? "回答済み" : "未回答")
    );

    const text = createText("item-text", item.text);
    const hint = createText("scroll-hint", "");
    const buttons = [UNDERSTOOD, NOT_UNDERSTOOD].map((answer) => createAnswerButton(item, answer));

    card.append(
        info,
        text,
        hint,
        ...buttons,
        createAnswerSummary(item, UNDERSTOOD),
        createAnswerSummary(item, NOT_UNDERSTOOD)
    );
    list.append(card);

    // 長い文章は、最後までスクロールするまでボタンを押せなくする。
    // 高さは画面に出したあとでないと測れないので、list に入れてから調べる
    const updateLock = () => {
        const isBottom = text.scrollHeight - text.scrollTop <= text.clientHeight + 4;
        if (isBottom || answered) {
            readItems.add(item);
        }
        const isRead = readItems.has(item);
        buttons.forEach((answerButton) => {
            answerButton.disabled = !isRead;
        });
        hint.textContent = isRead ? "" : "↓ 最後までスクロールするとボタンを押せます";
    };
    updateLock();
    text.addEventListener("scroll", updateLock);
}

function showItems() {
    showTabs();
    // 一度空にしてから、選んだ月の分を作り直す。新しいものを上に出す
    list.innerHTML = "";
    items
        .filter((item) => monthOf(item) === selectedMonth)
        .reverse()
        .forEach(createCard);
}

button.addEventListener("click", () => {
    const sharedItem = input.value.trim();
    if (sharedItem === "") {
        message.textContent = "共有事項を入力してください。";
        return;
    }
    items.push(createItem(sharedItem));
    saveItems();
    selectedMonth = toMonth(new Date()); // ほかの月を見ていても、登録したものが見えるようにする
    showItems();
    list.firstElementChild.classList.add("is-new"); // 今登録した1件だけに動きを付ける
    input.value = "";
    message.textContent = "登録しました。下の一覧のいちばん上に出ています。";
});

// 前に使った名前を入れておく（違う人なら書き換えて使う）
nameInput.value = localStorage.getItem(NAME_KEY) || "";
