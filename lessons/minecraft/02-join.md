# React when someone joins

Plugins react to **events**. When a player joins, Paper fires `PlayerJoinEvent`.

```java
@EventHandler
public void onJoin(PlayerJoinEvent event) {
    Player player = event.getPlayer();
    player.sendMessage("Hi " + player.getName());
}
```

- `@EventHandler` marks a method that listens.
- `+` glues texts together.

```quiz
{
  "question": "What marks a method as an event listener?",
  "options": [
    "@Listen",
    "@EventHandler",
    "#event"
  ],
  "answer": 1,
  "explain": "Without `@EventHandler` the method is never called.",
  "hints": [
    "It starts with @Event."
  ]
}
```

```fill
{
  "question": "Get the player who joined.",
  "code": "Player player = event.___();",
  "answers": [
    [
      "getPlayer"
    ]
  ],
  "explain": "`getPlayer` returns the player of the event.",
  "hints": [
    "get + what you want.",
    "Solution: getPlayer"
  ]
}
```

```order
{
  "question": "Order the listener.",
  "lines": [
    "@EventHandler",
    "public void onJoin(PlayerJoinEvent event) {",
    "    Player player = event.getPlayer();",
    "    player.sendMessage(\"Hello!\");",
    "}"
  ],
  "explain": "First the annotation, then the method, and you need the player before you can message them.",
  "hints": [
    "The annotation comes first."
  ]
}
```

```type
{
  "question": "Mini task: greet the player with a text followed by their name.",
  "starter": "Player player = event.getPlayer();\n",
  "solution": "Player player = event.getPlayer();\nplayer.sendMessage(\"Hello \" + player.getName());",
  "checks": [
    {
      "pattern": "player\\.sendMessage\\s*\\(\\s*\"((?:[^\"\\\\\\n]|\\\\.)*)\"\\s*\\+\\s*player\\.getName\\(\\)\\s*\\)\\s*;",
      "message": "Send \"some text\" + player.getName()",
      "capture": "join"
    }
  ],
  "chat": [
    "{join}Steve"
  ],
  "hints": [
    "Join text and name with +",
    "player.sendMessage(\"Hello \" + player.getName());"
  ]
}
```
