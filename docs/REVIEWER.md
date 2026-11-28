# Reviewer API

This is how the coach (a person or a script) gets new practice clips and posts
feedback. The feedback shows up on the player's quest card as stars plus text. If a
quest gets more than one review, the newest one is shown.

## Auth

Every request needs this header:

```
Authorization: Bearer $MQ_REVIEW_TOKEN
```

`MQ_REVIEW_TOKEN` is set in the Vercel project's environment variables (24+
random characters, e.g. `openssl rand -hex 24`). A missing or wrong token gets
`401 {"error":"unauthorized"}`. To revoke access, change the variable and
redeploy.

```bash
export MQ=https://<your-deployment>.vercel.app
export MQ_REVIEW_TOKEN=...   # from Vercel, never commit it
```

## List new uploads

`GET /api/review/submissions?since=<ISO 8601 time>`

- Returns uploads newer than `since`, oldest first. Leave `since` out to get all
  of them.
- Each upload has a `downloadUrl`: a signed link straight to the private
  Vercel Blob store. It works without the bearer token and **expires after 24
  hours** (`downloadExpiresAt`). Call the endpoint again to get fresh links.
- `nextSince` is the time to pass as `since` on the next poll.
- Clips are 360p H.264/AAC MP4s, shrunk on the player's phone before upload.

```bash
curl -s -H "Authorization: Bearer $MQ_REVIEW_TOKEN" \
  "$MQ/api/review/submissions?since=2026-11-30T00:00:00Z"
```

```json
{
  "submissions": [
    {
      "id": "unboxing-day-360p-P2SeiLWxiOHCFIuEeNjB",
      "questId": "q1-unbox",
      "questName": "Unboxer",
      "questBrief": "<the quest brief from the content pack>",
      "boss": false,
      "filename": "unboxing-day.mp4",
      "sizeBytes": 1687921,
      "durationSec": 15,
      "uploadedAt": "2026-11-30T05:32:40.724Z",
      "downloadUrl": "https://<store>.private.blob.vercel-storage.com/videos/q1-unbox/…mp4?vercel-blob-delegation=…&vercel-blob-signature=…",
      "downloadExpiresAt": "2026-12-01T05:35:57.040Z"
    }
  ],
  "nextSince": "2026-11-30T05:32:40.724Z"
}
```

`durationSec` comes from the phone and can be `null`. A bad `since` gets a `400`
with an example of the expected format.

Download a clip:

```bash
curl -L -o clip.mp4 "<downloadUrl>"
```

## Post feedback

`POST /api/review/feedback` with a JSON body:

| field | type | required | notes |
|---|---|---|---|
| `questId` | string | yes | a quest `id` from the content pack, e.g. `q1-unbox` in the sample pack |
| `stars` | integer 1–5 | yes | |
| `text` | string | yes | 1–2000 characters, line breaks are kept |
| `submissionId` | string | no | the `id` of the clip you reviewed |

```bash
curl -s -X POST "$MQ/api/review/feedback" \
  -H "Authorization: Bearer $MQ_REVIEW_TOKEN" \
  -H "content-type: application/json" \
  -d '{"questId":"q1-unbox","stars":4,"text":"Lovely first clip! Hold the opening shot 2 seconds longer.","submissionId":"unboxing-day-360p-P2SeiLWxiOHCFIuEeNjB"}'
```

On success you get `201` and the saved record:

```json
{"id":"2026-11-30T06-01-02-123Z-k3j9ab","createdAt":"2026-11-30T06:01:02.123Z","questId":"q1-unbox","stars":4,"text":"…","submissionId":"…"}
```

A bad body gets `400 {"error":"invalid feedback","details":[…]}`, with one line
per problem.

Feedback is append-only. To correct a review, post a new one; the card always
shows the newest.

## Remove an upload or feedback

To delete a clip (the video and its records) and take its points back off the
scoreboard:

```bash
curl -s -X DELETE -H "Authorization: Bearer $MQ_REVIEW_TOKEN" \
  "$MQ/api/review/submissions?id=<submission id>"
```

To delete all feedback for a quest:

```bash
curl -s -X DELETE -H "Authorization: Bearer $MQ_REVIEW_TOKEN" \
  "$MQ/api/review/feedback?questId=q1-unbox"
```

## Test mode

Set the `MQ_UNLOCK_ALL_UNTIL` environment variable to an ISO time, e.g.
`2026-11-26T17:30:00Z`, and every quest stays open until then. After that
time it switches itself off. Use it to check uploads before a quest's date,
then remove the variable.

## Keep the tone playful

The player sees exactly what you write. Open with what worked, then give one
concrete thing to try next time. Emoji welcome. 🎉

## A simple polling loop

```bash
SINCE=$(cat .last_since 2>/dev/null || echo 1970-01-01T00:00:00Z)
curl -s -H "Authorization: Bearer $MQ_REVIEW_TOKEN" "$MQ/api/review/submissions?since=$SINCE" > new.json
jq -r '.submissions[] | "\(.questId)\t\(.downloadUrl)"' new.json | while IFS=$'\t' read -r q url; do
  curl -sL -o "$q-$(date +%s).mp4" "$url"
done
jq -r .nextSince new.json > .last_since
```
