---
expect:
  projectId: string
  name: string
---

{
  "project": {
    "id": "{{input.projectId}}",
    "name": "{{input.name}}",
    "archived": false
  }
}
