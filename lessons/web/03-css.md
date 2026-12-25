# Colors with CSS

**CSS** changes how things look.

```html
<style>
  h1 { color: orange; }
</style>
<h1>Colorful</h1>
```

`h1` selects all headings, `color` is the property, `orange` is the value.

```quiz
{
  "question": "What does CSS control?",
  "options": [
    "How the page looks",
    "The server",
    "The password"
  ],
  "answer": 0,
  "explain": "HTML is the content, CSS is the style.",
  "hints": [
    "Think of colors."
  ]
}
```

```fill
{
  "question": "Make paragraphs blue.",
  "code": "p { ___: blue; }",
  "answers": [
    [
      "color"
    ]
  ],
  "explain": "`color` sets the text color.",
  "hints": [
    "American spelling.",
    "Solution: color"
  ]
}
```

```order
{
  "question": "Order the rule.",
  "lines": [
    "body {",
    "  background: black;",
    "  color: white;",
    "}"
  ],
  "explain": "Selector and `{` first, then the properties, then `}`. Here background comes first, as in the lesson order.",
  "hints": [
    "Start with the selector. Put background before color."
  ]
}
```

```type
{
  "question": "Mini task: give your heading a color.",
  "starter": "<style>\n  h1 {  }\n</style>\n<h1>Hello</h1>",
  "preview": true,
  "lang": "html",
  "solution": "<style>\n  h1 { color: orange; }\n</style>\n<h1>Hello</h1>",
  "checks": [
    {
      "pattern": "h1\\s*\\{[^}]*(?<![-\\w])color\\s*:\\s*(#[0-9a-fA-F]{3,8}|[a-zA-Z]+)\\s*;?[^}]*\\}",
      "message": "Inside h1 { } write color: a-color;",
      "capture": "color"
    }
  ],
  "hints": [
    "Property, colon, value, semicolon.",
    "h1 { color: orange; }"
  ]
}
```
