window.onload = init;

function init() {
    document.getElementById("password").addEventListener("keyup", checkPassword);
    document.getElementById("confirmPassword").addEventListener("keyup", comparePassword);
}

function checkPassword() {

}

function comparePassword() {
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
        document.getElementById("password").style.borderColor = "red";
        document.getElementById("confirmPassword").style.borderColor = "red";
        document.getElementById("submit").disabled = true;
        document.getElementById('errorPassword').innerText = "Les mots de passe ne correspondent pas";
    } else {
        document.getElementById("password").style.borderColor = "green";
        document.getElementById("confirmPassword").style.borderColor = "green";
        document.getElementById("submit").disabled = false;
        document.getElementById('errorPassword').innerText = "";
    }

}
