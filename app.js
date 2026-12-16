const input = document.getElementById("mitene-input");
const button = document.getElementById("mitene-button");
const list = document.getElementById("mitene-list");

const items = JSON.parse(localStorage.getItem("sharedItems") || "[]");

function showItems() {
    list.innerHTML = "";

    items.forEach(item => {
        const listItem = document.createElement("li");
        listItem.textContent = item;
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