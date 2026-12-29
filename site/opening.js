// Hide the hero until its opening plays. The timer is a safety net, so the name can never stay hidden.
document.documentElement.classList.add("is-opening");
window.openingTimer = setTimeout(() => document.documentElement.classList.remove("is-opening"), 7000);
