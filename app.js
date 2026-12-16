const input = document.getElementById("mitene-input");
const button = document.getElementById("mitene-button");
const list = document.getElementById("mitene-list");

const input = document.getElementById("mitene-input");
const button = document.getElementById("mitene-button");
const list = document.getElementById("mitene-list");
const rikaiButton = document.getElementById("rikai-button");

const items = JSON.parse(localStorage.getItem("sharedItems") || "[]");
let understood = Number(localStorage.getItem("understoodCount") || 0);

function showItems() {
    list.innerHTML = "";

    items.forEach((item, index) => {
        const listItem = document.createElement("li");
        listItem.textContent = item;

        if (index < understood) {
            listItem.textContent += "（理解済み）";
        }

        list.appendChild(listItem);
    });
}

showItems();

button.addEventListener("click", () => {
    const sharedItem = input.value.trim();

    if (sharedItem === "") {
        return;
    }

    items.push(sharedItem);
    localStorage.setItem("sharedItems", JSON.stringify(items));

    showItems();
    input.value = "";
});

rikaiButton.addEventListener("click", () => {
    if (items.length === 0) {
        return;
    }

    understood = items.length;
    localStorage.setItem("understoodCount", understood);

    showItems();
});