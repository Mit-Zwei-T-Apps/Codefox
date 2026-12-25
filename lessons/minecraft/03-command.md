# Your own command

Players type commands like `/hello`. In your plugin, a method runs when the command is used.

```java
if (command.getName().equals("hello")) {
    sender.sendMessage("Hello there!");
    return true;
}
```

- Compare texts with `.equals(...)`, not with `==`.
- `return true` tells the server the command worked.

```quiz
{
  "question": "How do you compare two texts in Java?",
  "options": [
    "a == b",
    "a.equals(b)",
    "a = b"
  ],
  "answer": 1,
  "explain": "`==` checks whether it is the same object, `equals` compares the content.",
  "hints": [
    "It is a method."
  ]
}
```

```fill
{
  "question": "Tell the server the command worked.",
  "code": "return ___;",
  "answers": [
    [
      "true"
    ]
  ],
  "explain": "`true` means success.",
  "hints": [
    "A boolean value.",
    "Solution: true"
  ]
}
```

```order
{
  "question": "Order the command check.",
  "lines": [
    "if (command.getName().equals(\"fly\")) {",
    "    sender.sendMessage(\"Whoosh!\");",
    "    return true;",
    "}"
  ],
  "explain": "Nothing after `return` is executed, so send the message first.",
  "hints": [
    "return ends the method."
  ]
}
```

```type
{
  "question": "Mini task: check for your own command name and answer the sender.",
  "starter": "",
  "solution": "if (command.getName().equals(\"hello\")) {\n    sender.sendMessage(\"Hi!\");\n    return true;\n}",
  "checks": [
    {
      "pattern": "command\\.getName\\(\\)\\.equals\\s*\\(\\s*\"([a-z]{1,20})\"\\s*\\)",
      "message": "Check command.getName().equals(\"name\") using only small letters.",
      "capture": "command"
    },
    {
      "pattern": "sender\\.sendMessage\\s*\\(\\s*\"((?:[^\"\\\\\\n]|\\\\.)*)\"\\s*\\)\\s*;",
      "message": "Answer with sender.sendMessage(\"...\");",
      "capture": "reply"
    },
    {
      "pattern": "return\\s+true\\s*;",
      "message": "Finish with return true;"
    }
  ],
  "chat": [
    "> /{command}",
    "{reply}"
  ],
  "hints": [
    "Three parts: if, sendMessage, return true",
    "if (command.getName().equals(\"hello\")) { sender.sendMessage(\"Hi!\"); return true; }"
  ]
}
```
