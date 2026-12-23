// ヨマセル：動き（app.js）
// 流れ：データ（items）を変える → 保存する → 画面を描き直す

const input = document.getElementById("mitene-input");
const button = document.getElementById("mitene-button");
const list = document.getElementById("mitene-list");
const nameInput = document.getElementById("name-input");
const nameMessage = document.getElementById("name-message");

// 答えの種類。同じ文字を何度も書くと打ち間違えやすいので、1か所にまとめる
const UNDERSTOOD = "理解した";
const NOT_UNDERSTOOD = "理解してない";

// 保存先の名前。以前の "sharedItems" とはデータの形が違うので、別の名前にして混ざるのを防ぐ
const STORAGE_KEY = "sharedItemsV2";

const items = loadItems();

// 共有事項1件分のデータを作る。
// 文章と答えをセットで持たせることで、「どの事項に・誰が・どう答えたか」が分かる
// answers の中身の例：[{ name: "さくら", answer: "理解した" }]
function createItem(text) {
    return { text: text, answers: [] };
}

function loadItems() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        return JSON.parse(saved);
    }

    // 初回だけ、以前の形式（文章だけの配列）で登録した共有事項を引き継ぐ。
    // 以前の「理解済み」は誰が押したか記録がないため、引き継がない
    const oldItems = JSON.parse(localStorage.getItem("sharedItems") || "[]");
    return oldItems.map((text) => createItem(text));
}

// localStorage は文字しか保存できないので、JSON という文字の形に変換する。
// 注意：保存先はこのブラウザの中だけ。他の人の端末とは共有されない
function saveItems() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function answerItem(item, answer) {
    const name = nameInput.value.trim();

    // 名前がないと誰の答えか分からないので、記録せずに入力をお願いする
    if (name === "") {
        nameMessage.textContent = "先に名前を入力してください。";
        nameInput.focus();
        return;
    }

    // 同じ人が答え直したら上書きする（1人が2回数えられるのを防ぐ）
    const previous = item.answers.find((entry) => entry.name === name);
    if (previous) {
        previous.answer = answer;
    } else {
        item.answers.push({ name: name, answer: answer });
    }

    saveItems();
    showItems();
}

// 「理解した」「理解してない」は動きがほぼ同じなので、1つの関数で両方作る
function createAnswerButton(item, answer) {
    const answerButton = document.createElement("button");
    answerButton.type = "button";
    answerButton.textContent = answer;

    // 今の名前の人が選んだ答えに印を付ける（色は style.css で付ける）
    const name = nameInput.value.trim();
    const isSelected = item.answers.some(
        (entry) => entry.name === name && entry.answer === answer
    );
    answerButton.setAttribute("aria-pressed", String(isSelected));

    // item をそのまま渡すので、どの共有事項のボタンが押されたか区別できる
    answerButton.addEventListener("click", () => answerItem(item, answer));
    return answerButton;
}

// 「理解した（2人）：さくら、けん」のような1行を作る
function createAnswerSummary(item, answer) {
    const names = item.answers
        .filter((entry) => entry.answer === answer)
        .map((entry) => entry.name);

    const summary = document.createElement("p");
    summary.className = "answer-summary";
    summary.textContent = `${answer}（${names.length}人）：${names.join("、") || "まだいません"}`;
    return summary;
}

function showItems() {
    // 一度空にしてから全件作り直す。データと画面がずれないようにするため
    list.innerHTML = "";

    items.forEach((item) => {
        const listItem = document.createElement("li");

        // 入力された文章は innerHTML ではなく textContent で入れる。
        // HTML として動かないので、悪意のあるコードを書き込まれても実行されない。
        // 改行は style.css の .item-text（white-space: pre-wrap）で表示する
        const text = document.createElement("p");
        text.className = "item-text";
        text.textContent = item.text;

        const scrollHint = document.createElement("p");
        scrollHint.className = "scroll-hint";

        const understoodBtn = createAnswerButton(item, UNDERSTOOD);
        const notUnderstoodBtn = createAnswerButton(item, NOT_UNDERSTOOD);

        // 最初はボタンを無効化しておく（短い文章ならすぐ下の判定で有効になる）
        understoodBtn.disabled = true;
        notUnderstoodBtn.disabled = true;

        listItem.append(
            text,
            scrollHint,
            understoodBtn,
            notUnderstoodBtn,
            createAnswerSummary(item, UNDERSTOOD),
            createAnswerSummary(item, NOT_UNDERSTOOD)
        );
        list.appendChild(listItem);

        // 画面に追加（append）した直後でないと高さが測れないため、ここで判定する
        const unlockIfRead = () => {
            // 全体の高さ(scrollHeight) - スクロール位置(scrollTop) <= 表示枠の高さ(clientHeight) + 余裕4px
            const isBottom =
                text.scrollHeight - text.scrollTop <= text.clientHeight + 4;

            if (isBottom) {
                understoodBtn.disabled = false;
                notUnderstoodBtn.disabled = false;
                scrollHint.textContent = ""; // 読み終わったら案内を消す
            }
        };

        // 最初の判定：スクロール不要な短い文章ならこの瞬間にロック解除される
        unlockIfRead();

        // まだロック中（＝長文でスクロールが必要）なら案内を出してスクロールを監視
        if (understoodBtn.disabled) {
            scrollHint.textContent = "↓ 最後までスクロールするとボタンを押せます";
            text.addEventListener("scroll", unlockIfRead);
        }
    });
}

button.addEventListener("click", () => {
    // trim() は前後の余分な空白と改行だけを消す。文章の途中の改行は残る
    const sharedItem = input.value.trim();

    if (sharedItem === "") {
        return;
    }

    items.push(createItem(sharedItem));
    saveItems();
    showItems();
    // 今登録した1件（一覧の最後）だけに、出てくる動きを付ける
    list.lastElementChild.classList.add("is-new");
    input.value = "";
});

nameInput.addEventListener("input", () => {
    nameMessage.textContent = "";
    // 名前が変わると「自分が選んだ答え」も変わるので、ボタンの印を付け直す
    showItems();
});

// ページを開いたときに、保存済みの内容を表示する
showItems();