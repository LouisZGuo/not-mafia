# Custom Connection Close Codes

## Normal Operation Close Codes

| Code | Description   | Example                                                  |
| ---- | ------------- | -------------------------------------------------------- |
| 4200 | Left the room | Pressing the 'Leave Room' button                         |
| 4201 | Kicked        | Spamming a room's chat and getting kicked by a moderator |

## Error Close Codes

| Code | Description                    | Example                                                            |
| ---- | ------------------------------ | ------------------------------------------------------------------ |
| 4401 | Invalid urlSearchParam value   | Attempting to use 'john-doe' as a username                         |
| 4402 | Room not found                 | Joining room 'giggles_turmoil' before your friend creates the room |
| 4403 | Room is full                   | Joining a room after all 23 of your other friends joined           |
| 4404 | Room is closed                 | Joining a room after the host closed it                            |
| 4405 | Already connected to this room | Joining a room when already connected in a different tab           |
| 4406 | Username already in use        | Joining a room as 'john' when someone else has the name 'john'     |
| 4407 | Invalid message                | Sending 'memo' instead of 'client-memo' messages                   |
| 4408 | Insufficient permission        | Trying to promote a guest as a moderator                           |
