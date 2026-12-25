# Variables

A **variable** is a named box that stores a value.

```java
String name = "Alex";
int age = 12;
System.out.println(name);
```

- `String` holds text.
- `int` holds whole numbers.
- `=` puts the value on the right into the box on the left.

```quiz
{
  "question": "Which type holds the number 42?",
  "options": [
    "String",
    "int",
    "text"
  ],
  "answer": 1,
  "explain": "`int` is for whole numbers.",
  "hints": [
    "It is short for \"integer\"."
  ]
}
```

```fill
{
  "question": "Create a text variable.",
  "code": "___ city = \"Berlin\";",
  "answers": [
    [
      "String"
    ]
  ],
  "explain": "Text uses the type `String`, with a capital S.",
  "hints": [
    "Text type, capital letter.",
    "Solution: String"
  ]
}
```

```quiz
{
  "question": "What does this print?\n\nint a = 3;\nint b = a + 4;\nSystem.out.println(b);",
  "options": [
    "a + 4",
    "34",
    "7"
  ],
  "answer": 2,
  "explain": "`a` is 3, so `b` is 3 + 4 = 7.",
  "hints": [
    "Replace a with its value."
  ]
}
```

```type
{
  "question": "Mini task: create a String variable called name with your name.",
  "starter": "",
  "solution": "String name = \"Alex\";",
  "checks": [
    {
      "pattern": "String\\s+name\\s*=\\s*\"((?:[^\"\\\\\\n]|\\\\.)*)\"\\s*;",
      "message": "Declare it like this: String name = \"...\";",
      "capture": "name"
    }
  ],
  "output": "name = {name}",
  "hints": [
    "Begin with the type: String",
    "String name = \"...\"; with your own text"
  ]
}
```
