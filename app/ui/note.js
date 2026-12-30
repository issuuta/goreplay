const [a, b] = JSON.parse(decodeURIComponent(location.hash.slice(1))); document.querySelector('b').textContent = a; document.querySelector('span').textContent = b;
