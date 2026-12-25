document.getElementById("text").textContent = decodeURIComponent(location.hash.slice(1));
addEventListener("hashchange", () => (document.getElementById("text").textContent = decodeURIComponent(location.hash.slice(1))));
