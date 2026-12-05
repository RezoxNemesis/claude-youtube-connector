# Homework (weekly film of 6 Dec 2026): follow-up tasks

| Video | Link | Goes public (IST) |
|---|---|---|
| Long film | https://youtu.be/gBNxIjZVEaU | Sun 6 Dec 2026, 18:00 |
| Short A | https://youtu.be/XtOcHkWQmAs | Sun 6 Dec 2026, 18:20 |
| Short B | https://youtu.be/zifLEjxqk0c | Sun 6 Dec 2026, 20:30 |

- `shortA/captions.json`: Short A's subtitles (en, hi) and Hindi title/description. The upload run could not add them (YouTube answered "video not found" a few seconds after the upload); this task was run on 5 Dec and added them.
- `*/comment.json`: the first comment for each video. A comment cannot be posted on a private video, so these are run once each video is public:
  `gh api -X POST repos/RezoxNemesis/claude-youtube-connector/actions/workflows/youtube-task.yml/dispatches -f ref=<branch or main> -f 'inputs[task_file]=tasks/homework/long/comment.json'`
- The `.srt` files are the caption tracks that are on the three videos.
