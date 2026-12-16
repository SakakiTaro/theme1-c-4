const input = document.getElementById("mitene-input");
const button = document.getElementById("mitene-button");
const list = document.getElementById("mitene-list");

button.addEventListener("click", () => {
    const sharedItem = input.value.trim();

    if (sharedItem === "") {
        return;
    }

    const listItem = document.createElement("li");
    listItem.textContent = sharedItem;
    list.appendChild(listItem);

    input.value = "";
});