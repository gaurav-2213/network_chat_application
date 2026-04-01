import { io } from "https://cdn.socket.io/4.7.2/socket.io.esm.min.js";
const socket =io('http://localhost:8001');
const form=document.getElementById('send-container');
const messageInput=document.getElementById('messageInp');
const messageContainer =document.querySelector(".container");

const append =(message,position)=>{
    const messageElement =document.createElement('div');
    messageElement.innerText =message;
    messageElement.classList.add('message');
    if (position) {
        messageElement.classList.add(position);
    }
    messageContainer.append(messageElement);
    messageContainer.scrollTop =messageContainer.scrollHeight;
};

form.addEventListener('submit',(e)=>{
    e.preventDefault();
    const message =messageInput.value;
    if(message.trim().length === 0) return;
    
    console.log("Sending message:",message); 
    append(`You: ${message}`,'right');
    socket.emit('send',message);
    messageInput.value ='';
});

const name =prompt("Enter your name to join");
socket.emit('new-user-joined',name);

// Load previous chat history
socket.on("chat-history", (history) => {
    history.forEach(data => {
        const position = (data.name === name) ? 'right' : 'left';
        const displayName = (data.name === name) ? 'You' : data.name;
        append(`${displayName}: ${data.message}`, position);
    });
});

socket.on('user-joined', name => {
    append(`${name} joined the chat`, 'left');
});

socket.on("receive", (data) => {
    append(`${data.name}: ${data.message}`, "left");
});

socket.on('left', name => {
    append(`${name} left the chat`, 'left');
});