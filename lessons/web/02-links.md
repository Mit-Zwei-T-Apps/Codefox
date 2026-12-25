# Links and lists

A link uses the `<a>` tag. The address goes into the `href` attribute.

```html
<a href="https://example.com">Visit</a>
<ul>
  <li>Java</li>
  <li>HTML</li>
</ul>
```

`<ul>` is a list, each `<li>` is one item.

```quiz
{
  "question": "Which attribute holds the address of a link?",
  "options": [
    "src",
    "href",
    "link"
  ],
  "answer": 1,
  "explain": "`href` is the link target.",
  "hints": [
    "It starts with h."
  ]
}
```

```fill
{
  "question": "Add a list item.",
  "code": "<ul>\n  <___>Apple</li>\n</ul>",
  "answers": [
    [
      "li"
    ]
  ],
  "explain": "`li` means \"list item\".",
  "hints": [
    "Short for list item.",
    "Solution: li"
  ]
}
```

```order
{
  "question": "Order the list.",
  "lines": [
    "<ul>",
    "<li>One</li>",
    "<li>Two</li>",
    "</ul>"
  ],
  "explain": "Items go between `<ul>` and `</ul>`, in reading order.",
  "hints": [
    "One comes before Two."
  ]
}
```

```type
{
  "question": "Mini task: create a link to any https address.",
  "starter": "",
  "preview": true,
  "lang": "html",
  "solution": "<a href=\"https://example.com\">Visit</a>",
  "checks": [
    {
      "pattern": "<a\\s+href=\"https://[^\"\\s]+\"\\s*>[^<]+</a>",
      "message": "Use <a href=\"https://...\">Text</a>"
    }
  ],
  "hints": [
    "Start with <a href=\"",
    "Do not forget the text and </a>"
  ]
}
```
