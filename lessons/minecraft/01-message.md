# Talk to the player

A **plugin** adds features to a Minecraft server. We use **Paper**.

To send a chat message to a player, call `sendMessage`:

```java
player.sendMessage("Welcome!");
```

`player` is the object, `sendMessage` is the method, and the text in quotes is what appears in chat.

```quiz
{
  "question": "What does sendMessage do?",
  "options": [
    "Shows a chat message to that player",
    "Kicks the player",
    "Saves the world"
  ],
  "answer": 0,
  "explain": "The message appears only in that player's chat.",
  "hints": [
    "Read the method name."
  ]
}
```

```fill
{
  "question": "Send a message.",
  "code": "player.___(\"Good luck!\");",
  "answers": [
    [
      "sendMessage"
    ]
  ],
  "explain": "Method names start small, then each new word is capitalised.",
  "hints": [
    "Two words: send + message.",
    "Solution: sendMessage"
  ]
}
```

```quiz
{
  "question": "Which line is correct?",
  "options": [
    "player.sendMessage(Hi);",
    "player.sendMessage(\"Hi\");",
    "Player.SendMessage(\"Hi\")"
  ],
  "answer": 1,
  "explain": "Text needs quotes, and the line needs a semicolon.",
  "hints": [
    "Check quotes and capital letters."
  ]
}
```

```type
{
  "question": "Mini task: send the player a welcome message.",
  "starter": "",
  "solution": "player.sendMessage(\"Welcome to my server!\");",
  "checks": [
    {
      "pattern": "player\\.sendMessage\\s*\\(\\s*\"((?:[^\"\\\\\\n]|\\\\.)*)\"\\s*\\)\\s*;",
      "message": "Use player.sendMessage(\"your text\");",
      "capture": "welcome"
    }
  ],
  "chat": [
    "{welcome}"
  ],
  "hints": [
    "Start with player.",
    "player.sendMessage(\"...\");"
  ]
}
```
