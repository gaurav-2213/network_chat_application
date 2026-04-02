// node server which will handle socket io connections
const sqlite3 = require('sqlite3').verbose();

const io=require('socket.io')(8001, {
    cors:{ 
      origin: "*",
    }
});

// Initialize SQLite database
const db = new sqlite3.Database('./chat.db', (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        // Create messages table if it doesn't exist
        db.run(`CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            message TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )`, (err) => {
            if (err) {
                console.error("Error creating table", err.message);
            }
        });
    }
});

const users={};

io.on('connection',(socket) => {
    //listen krega incomming events ko
    socket.on('new-user-joined', (name) => {
        console.log("New user",name);
        
        // Fetch last 50 messages and send them to the new user
        db.all("SELECT name, message, timestamp FROM messages ORDER BY timestamp DESC LIMIT 50", [], (err, rows) => {
            if (err) {
                console.error("Error fetching messages", err.message);
                return;
            }
            // Reverse the array to send them in chronological order
            socket.emit('chat-history', rows.reverse());
            
            //sockets connects ko listen krega
            users[socket.id] = name; 
            socket.broadcast.emit('user-joined',name);
            io.emit('active-users', Object.values(users));
            // jisne join kiya usko chorke sbko emit krega
        });
    });

    socket.on('send', message => {
        const name = users[socket.id];
        // Insert message into database
        db.run("INSERT INTO messages (name, message) VALUES (?, ?)", [name, message], (err) => {
            if (err) {
                console.error("Error inserting message", err.message);
            }
        });
        
        socket.broadcast.emit('receive',{message: message, name:name});
    });

    socket.on('disconnect', () => {
        if(users[socket.id]){
            socket.broadcast.emit('left',users[socket.id]);
            delete users[socket.id];
            io.emit('active-users', Object.values(users));
        }
    });
});