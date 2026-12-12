---
expect:
  projectId: string
  url: string
---

{
  "endpoint": {
    "id": "end_new",
    "projectId": "{{input.projectId}}",
    "name": "solopewpew.com",
    "url": "{{input.url}}"
  }
}
