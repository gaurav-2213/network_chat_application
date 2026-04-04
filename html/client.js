import { io } from "https://cdn.socket.io/4.7.2/socket.io.esm.min.js";
const socket = io('http://localhost:8001');

const form = document.getElementById('send-container');
const messageInput = document.getElementById('messageInp');
const messageContainer = document.querySelector(".message-container");

const loginForm = document.getElementById('login-form');
const loginModal = document.getElementById('loginModal');
const nameInput = document.getElementById('nameInput');

const userList = document.getElementById('userList');
const userCount = document.getElementById('userCount');

let myName = "";

// Format Time helper
const formatTime = (dateString) => {
    const date = dateString ? new Date(dateString) : new Date();
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

// Append message helper
const append = (name, message, position, timestamp) => {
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
            // right -> don't show name
            innerHTML = `
                <div class="message-bubble">${message}</div>
                <div class="message-time">${timeStr}</div>
            `;
        }
    }

    messageElement.innerHTML = innerHTML;
    messageContainer.append(messageElement);
    messageContainer.scrollTop = messageContainer.scrollHeight;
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

// Chat Logic
form.addEventListener('submit', (e) => {
    e.preventDefault();
    const message = messageInput.value.trim();
    if (message.length === 0) return;
    
    append(myName, message, 'right');
    socket.emit('send', message);
    messageInput.value = '';
});

// Socket Events
socket.on("chat-history", (history) => {
    messageContainer.innerHTML = ''; // clear initial empty state if any
    history.forEach(data => {
        const position = (data.name === myName) ? 'right' : 'left';
        append(data.name, data.message, position, data.timestamp);
    });
});

socket.on('user-joined', name => {
    append("", `${name} joined the chat`, 'center');
});

socket.on("receive", (data) => {
    append(data.name, data.message, "left");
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
        
        const initial = user ? user.charAt(0).toUpperCase() : '?';
        
        li.innerHTML = `
            <div class="user-avatar">${initial}</div>
            <span class="user-name">${user}</span>
            <div class="online-indicator"></div>
        `;
        userList.appendChild(li);
    });
});