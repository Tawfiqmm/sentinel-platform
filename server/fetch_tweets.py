#!/usr/bin/env python3
"""
Tweet fetcher using twikit — called from Node.js via child_process.
Usage: python3 fetch_tweets.py <username1> [username2] ...
Output: JSON array of tweet objects written to stdout.
Credentials are read from X_USERNAME, X_EMAIL, X_PASSWORD env vars.
A cookies.json file is persisted to avoid re-login on every call.
"""

import asyncio
import json
import os
import sys
import traceback
from pathlib import Path

COOKIES_FILE = Path(__file__).parent / "x_cookies.json"


async def main():
    usernames = sys.argv[1:]
    if not usernames:
        print(json.dumps([]))
        return

    # Strip leading @ from username if present
    username = os.environ.get("X_USERNAME", "").lstrip("@")
    email = os.environ.get("X_EMAIL", "")
    password = os.environ.get("X_PASSWORD", "")

    if not username or not password:
        print(json.dumps({"error": "X_USERNAME or X_PASSWORD not set"}))
        sys.exit(1)

    try:
        from twikit import Client

        client = Client("en-US")

        # Re-use saved cookies to avoid repeated logins
        logged_in = False
        if COOKIES_FILE.exists():
            try:
                client.load_cookies(str(COOKIES_FILE))
                logged_in = True
            except Exception:
                COOKIES_FILE.unlink(missing_ok=True)

        # Login if no valid cookies
        if not logged_in:
            await client.login(
                auth_info_1=username,
                auth_info_2=email,
                password=password,
            )
            client.save_cookies(str(COOKIES_FILE))

        all_tweets = []

        for handle in usernames:
            handle = handle.lstrip("@")
            try:
                user = await client.get_user_by_screen_name(handle)
                tweets = await user.get_tweets("Tweets", count=8)
                for t in tweets:
                    # Extract media URLs if present
                    media_urls = []
                    if hasattr(t, "media") and t.media:
                        for m in t.media:
                            if hasattr(m, "media_url_https"):
                                media_urls.append(m.media_url_https)

                    all_tweets.append({
                        "id": t.id,
                        "username": handle,
                        "displayName": user.name,
                        "profileImageUrl": user.profile_image_url,
                        "text": t.full_text or t.text or "",
                        "createdAt": t.created_at if isinstance(t.created_at, str) else str(t.created_at),
                        "likeCount": t.favorite_count or 0,
                        "retweetCount": t.retweet_count or 0,
                        "replyCount": t.reply_count or 0,
                        "mediaUrls": media_urls,
                        "url": f"https://x.com/{handle}/status/{t.id}",
                    })
            except Exception as e:
                # Don't fail entire batch for one bad account
                all_tweets.append({
                    "error": str(e),
                    "username": handle,
                })

        print(json.dumps(all_tweets))

    except Exception as e:
        print(json.dumps({"error": str(e), "trace": traceback.format_exc()}))
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
