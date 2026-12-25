# Your first page

**HTML** describes what is on a page. It uses **tags**.

```html
<h1>My page</h1>
<p>Welcome!</p>
```

- `<h1>` is a big heading, `<p>` is a paragraph.
- A closing tag has a slash: `</p>`.

```quiz
{
  "question": "Which tag makes the biggest heading?",
  "options": [
    "<p>",
    "<h1>",
    "<big>"
  ],
  "answer": 1,
  "explain": "`h1` is the top heading level.",
  "hints": [
    "h stands for heading."
  ]
}
```

```fill
{
  "question": "Close the paragraph.",
  "code": "<p>Hello<___>",
  "answers": [
    [
      "/p"
    ]
  ],
  "explain": "Closing tags start with a slash.",
  "hints": [
    "Slash + tag name.",
    "Solution: /p"
  ]
}
```

```order
{
  "question": "Order the page.",
  "lines": [
    "<!DOCTYPE html>",
    "<html>",
    "<body>",
    "<h1>Hi</h1>",
    "</body>",
    "</html>"
  ],
  "explain": "Tags are nested like boxes: the last opened is closed first.",
  "hints": [
    "DOCTYPE is always first."
  ]
}
```

```type
{
  "question": "Mini task: write a heading and a paragraph.",
  "starter": "",
  "preview": true,
  "lang": "html",
  "solution": "<h1>My page</h1>\n<p>Welcome!</p>",
  "checks": [
    {
      "pattern": "<h1>\\s*([^<]+?)\\s*</h1>",
      "message": "Add a heading: <h1>...</h1>",
      "capture": "heading"
    },
    {
      "pattern": "<p>\\s*([^<]+?)\\s*</p>",
      "message": "Add a paragraph: <p>...</p>",
      "capture": "text"
    }
  ],
  "hints": [
    "You need two tag pairs.",
    "<h1>Title</h1> and <p>Text</p>"
  ]
}
```
