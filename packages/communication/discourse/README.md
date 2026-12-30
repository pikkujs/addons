# @pikku/addon-discourse

Consume the Discourse forum API.

## Use it

```bash
bun add @pikku/addon-discourse
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'discourse', package: '@pikku/addon-discourse' })
```

## Variables

- `DISCOURSE_BASE_URL` — The base URL for the Discourse API.

## Credentials

Each user connects their own.

- `discourse` — Consume the Discourse forum API.

## Functions

- `categoryCreate` — Create a category.
- `categoryGetAll` — Get all categories.
- `categoryUpdate` — Update a category.
- `groupCreate` — Create a group.
- `groupGetAll` — Get all groups.
- `groupGet` — Get a group by name.
- `groupUpdate` — Update a group.
- `postCreate` — Create a post.
- `postGetAll` — Get all posts.
- `postGet` — Get a post.
- `postUpdate` — Update a post.
- `userCreate` — Create a user.
- `userGetAll` — Get all users.
- `userGet` — Get a user by username.
- `userGroupAdd` — Add users to a group.
- `userGroupRemove` — Remove users from a group.
