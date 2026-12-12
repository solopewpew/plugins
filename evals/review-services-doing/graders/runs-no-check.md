---
type: regex
target: trace
pattern: "\"name\":\\s*\"mcp__plugin_solopewpew_solopewpew__(create_project|attach_health_endpoint|rename_project|archive_project|unarchive_project|edit_health_endpoint|delete_health_endpoint|verify_health_endpoint|check_health_endpoint|check_all_health_endpoints)\""
match: not_contains
arm: both
---
