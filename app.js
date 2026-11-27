const $ = (id) => document.getElementById(id);
const input = $("promptInput"), sendBtn = $("sendBtn"), messages = $("messages");
let chats = [], activeChat = null, busy = false;

function newChat() {
  activeChat = { id: Date.now(), title: "New chat", model: $("modelSelect").value, messages: [] };
  chats.unshift(activeChat); renderHistory(); messages.innerHTML = "";
  $("welcome").style.display = "block"; input.focus(); closeMenu();
}
function renderHistory() {
  const host = $("historyList");
  host.innerHTML = "";
  if (!chats.length) { host.innerHTML = '<div class="empty-history">Your conversations will appear here.</div>'; return; }
  chats.forEach(chat => {
    const b = document.createElement("button"); b.className = "history-item";
    b.textContent = chat.title; b.onclick = () => loadChat(chat.id); host.appendChild(b);
  });
}
function loadChat(id) {
  activeChat = chats.find(c => c.id === id); if (!activeChat) return;
  $("modelSelect").value = activeChat.model; messages.innerHTML = "";
  $("welcome").style.display = activeChat.messages.length ? "none" : "block";
  activeChat.messages.forEach(m => addMessage(m.role, m.content)); closeMenu();
}
function addMessage(role, content) {
  const row = document.createElement("div"); row.className = `message ${role}`;
  const avatar = document.createElement("div"); avatar.className = "avatar"; avatar.textContent = role === "user" ? "YOU" : "ZH";
  const body = document.createElement("div"); body.className = "message-body"; body.textContent = content;
  row.append(avatar, body); messages.appendChild(row); messages.scrollTop = messages.scrollHeight;
  return body;
}
async function sendMessage(text) {
  if (busy || !text.trim()) return;
  if (!activeChat) newChat();
  const prompt = text.trim(); input.value = ""; input.style.height = "auto";
  $("welcome").style.display = "none";
  activeChat.model = $("modelSelect").value;
  if (!activeChat.messages.length) { activeChat.title = prompt.slice(0, 34); renderHistory(); }
  activeChat.messages.push({ role: "user", content: prompt }); addMessage("user", prompt);
  const replyNode = addMessage("assistant", "Thinking…"); replyNode.classList.add("typing");
  busy = true; sendBtn.disabled = true;
  try {
    const response = await fetch("/.netlify/functions/chat", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: activeChat.model, messages: activeChat.messages })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed. Check your API configuration.");
    replyNode.classList.remove("typing"); replyNode.textContent = data.reply || "No response returned.";
    activeChat.messages.push({ role: "assistant", content: replyNode.textContent });
  } catch (err) {
    replyNode.classList.remove("typing");
    replyNode.textContent = `Connection error: ${err.message}\n\nTo enable AI, deploy this project to Netlify and add the provider API key in Site configuration → Environment variables.`;
  } finally { busy = false; sendBtn.disabled = false; input.focus(); }
}
sendBtn.addEventListener("click", () => sendMessage(input.value));
input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input.value); } });
input.addEventListener("input", () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 180) + "px"; });
$("newChat").onclick = newChat;
$("modelSelect").addEventListener("change", () => { if (activeChat) activeChat.model = $("modelSelect").value; });
document.querySelectorAll(".suggestion").forEach(b => b.addEventListener("click", () => sendMessage(b.dataset.prompt)));
function closeMenu() { $("sidebar").classList.remove("open"); $("backdrop").classList.remove("show"); }
$("openSidebar").onclick = () => { $("sidebar").classList.add("open"); $("backdrop").classList.add("show"); };
$("closeSidebar").onclick = closeMenu; $("backdrop").onclick = closeMenu;
newChat();
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("/service-worker.js").catch(()=>{}));
