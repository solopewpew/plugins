---
expect:
  endpointId: string
  name: string
  url: string
---

{
  "endpoint": {
    "id": "{{input.endpointId}}",
    "name": "{{input.name}}",
    "url": "{{input.url}}",
    "projectIds": [
      "prj_website"
    ],
    "revision": 2
  }
}
