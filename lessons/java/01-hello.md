# Your first output

Java programs run line by line. To show text on screen you use `System.out.println`.

```java
System.out.println("Hello!");
```

- The text goes inside **double quotes**.
- Every statement ends with a **semicolon** `;`.
- Java cares about capital letters: `System` is not `system`.

```quiz
{
  "question": "Which line prints Hi?",
  "options": [
    "print Hi",
    "System.out.println(\"Hi\");",
    "system.out.println(\"Hi\")"
  ],
  "answer": 1,
  "explain": "`System` starts with a capital S and the line ends with a semicolon.",
  "hints": [
    "Look at capital letters and the semicolon."
  ]
}
```

```fill
{
  "question": "Complete the line.",
  "code": "System.out.___(\"Java is fun\");",
  "answers": [
    [
      "println"
    ]
  ],
  "explain": "`println` means \"print line\".",
  "hints": [
    "It is short for \"print line\".",
    "Solution: println"
  ]
}
```

```order
{
  "question": "Put the program in order.",
  "lines": [
    "public class Main {",
    "    public static void main(String[] args) {",
    "        System.out.println(\"Start\");",
    "    }",
    "}"
  ],
  "explain": "Java starts in the `main` method, which lives inside a class.",
  "hints": [
    "The class is the outer box, `main` is inside it."
  ]
}
```

```type
{
  "question": "Mini task: print your own greeting.",
  "starter": "",
  "solution": "System.out.println(\"Hello, Codefox!\");",
  "checks": [
    {
      "pattern": "System\\.out\\.println\\s*\\(\\s*\"((?:[^\"\\\\\\n]|\\\\.)*)\"\\s*\\)\\s*;",
      "message": "Write System.out.println(\"your text\");",
      "capture": "greeting"
    }
  ],
  "output": "{greeting}",
  "hints": [
    "Start with System.out.println(",
    "Put your text in double quotes and finish with );"
  ]
}
```
