import { io } from "https://cdn.socket.io/4.7.2/socket.io.esm.min.js";
const socket = io('http://localhost:8001');

const form = document.getElementById('send-container');
const messageInput = document.getElementById('messageInp');
const globalContainer = document.querySelector(".message-container");
const privateContainer = document.getElementById('private-messages') || null;


const loginForm = document.getElementById('login-form');
const loginModal = document.getElementById('loginModal');
const nameInput = document.getElementById('nameInput');

const userList = document.getElementById('userList');
const userCount = document.getElementById('userCount');

let myName = "";
let currentTab = 'global';
let currentPrivateUser = null;
let typingTimer = null;
let typingUsers = new Set();


// Format Time helper
const formatTime = (dateString) => {
    const date = dateString ? new Date(dateString) : new Date();
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

// Append message helper
const getCurrentContainer = () => currentTab === 'global' ? globalContainer : privateContainer;

const append = (name, message, position, timestamp, container = null) => {
    container = container || getCurrentContainer();
    if (!container) return;
    const messageElement = document.createElement('div');
    messageElement.classList.add('message', position);

    let innerHTML = '';
    
    if (position === 'center') {
        innerHTML = `<div class="message-bubble">${message}</div>`;
    } else {
        const timeStr = formatTime(timestamp);
        if (position === 'left') {
            innerHTML = `
                <div class="message-sender">${name}</div>
                <div class="message-bubble">${message}</div>
                <div class="message-time">${timeStr}</div>
            `;
        } else {
            innerHTML = `
                <div class="message-bubble">${message}</div>
                <div class="message-time">${timeStr}</div>
            `;
        }
    }

    messageElement.innerHTML = innerHTML;
    container.append(messageElement);
    container.scrollTop = container.scrollHeight;
};


// Login Logic
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    if (!name) return;
    
    myName = name;
    loginModal.classList.add('hidden');
    // Set focus to message input after login
    setTimeout(() => messageInput.focus(), 300);
    socket.emit('new-user-joined', myName);
});

// Typing logic
let typingTimeout;
messageInput.addEventListener('input', () => {
    socket.emit('typing');
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => {
        socket.emit('stop-typing');
    }, 1000);
});

// Chat Logic
form.addEventListener('submit', (e) => {
    e.preventDefault();
    const message = messageInput.value.trim();
    if (message.length === 0) return;
    
    append(myName, message, 'right');
    if (currentPrivateUser) {
        socket.emit('private-message', {targetName: currentPrivateUser, message});
    } else {
        socket.emit('send', message);
    }
    messageInput.value = '';
});


// Socket Events
socket.on("chat-history", (history) => {
    globalContainer.innerHTML = ''; // clear initial empty state if any
    history.forEach(data => {
        const position = (data.name === myName) ? 'right' : 'left';
        append(data.name, data.message, position, data.timestamp, globalContainer);
    });
});


socket.on('user-joined', name => {
    append("", `${name} joined the chat`, 'center');
});

socket.on("receive", (data) => {
    append(data.name, data.message, "left", null, globalContainer);
});


socket.on('left', name => {
    append("", `${name} left the chat`, 'center');
});

// Active Users Logic
socket.on('active-users', (users) => {
    userList.innerHTML = '';
    userCount.innerText = users.length;
    
    users.forEach(user => {
        const li = document.createElement('li');
        li.classList.add('user-item');
        li.dataset.user = user;
        li.style.cursor = 'pointer';
        li.onclick = () => setPrivateChat(user);
        
        const initial = user ? user.charAt(0).toUpperCase() : '?';
        
        li.innerHTML = `
            <div class="user-avatar">${initial}</div>
            <span class="user-name">${user}</span>
            <div class="online-indicator"></div>
        `;
        userList.appendChild(li);
    });
});

// Private chat functions
function setPrivateChat(user) {
    if (user === myName) return;
    currentPrivateUser = user;
    currentTab = 'private';
    if (privateContainer) {
        privateContainer.innerHTML = '';
        privateContainer.style.display = 'flex';
        privateContainer.classList.add('container');
        globalContainer.style.display = 'none';
        append('', `${user} - Private Chat`, 'center', null, privateContainer);
    }
    updateTabUI();
}

function updateTabUI() {
    const title = document.getElementById('chat-title');
    const globalSwitch = document.getElementById('global-switch');
    if (title) title.textContent = currentPrivateUser ? `Chat with ${currentPrivateUser}` : 'Global Room';
    if (globalSwitch) globalSwitch.style.display = currentPrivateUser ? 'inline-block' : 'none';
}


// Global tab switch (add button later)
function setGlobalChat() {
    currentPrivateUser = null;
    currentTab = 'global';
    if (privateContainer) privateContainer.style.display = 'none';
    globalContainer.style.display = 'flex';
    updateTabUI();
}

// Typing indicator
function updateTypingIndicator(container = getCurrentContainer()) {
    const indicator = container.querySelector('.typing-indicator') || createTypingIndicator(container);
    if (typingUsers.size > 0) {
        indicator.textContent = [...typingUsers].join(', ') + ' is typing...';
        indicator.style.display = 'block';
    } else {
        indicator.style.display = 'none';
    }
}

function createTypingIndicator(container) {
    const indicator = document.createElement('div');
    indicator.className = 'message center typing-indicator';
    indicator.innerHTML = '<div class="message-bubble"></div>';
    container.appendChild(indicator);
    return indicator.querySelector('.message-bubble');
}

socket.on('typing', (name) => {
    if (name !== myName) {
        typingUsers.add(name);
        updateTypingIndicator();
    }
});

socket.on('stop-typing', (name) => {
    typingUsers.delete(name);
    updateTypingIndicator();
});

socket.on('private-receive', (data) => {
    if (currentPrivateUser === data.to || currentPrivateUser === data.name) {
        const position = data.isOwn ? 'right' : 'left';
        append(data.name, data.message, position, null, privateContainer);
    }
});
