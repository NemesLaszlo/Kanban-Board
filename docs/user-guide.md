# User guide

- [Boards](#boards)
- [The board](#the-board)
- [Tasks](#tasks)
- [Columns and limits](#columns-and-limits)
- [People and labels](#people-and-labels)
- [Finding tasks](#finding-tasks)
- [Working with others](#working-with-others)
- [The flow page](#the-flow-page)
- [Backups](#backups)
- [Keyboard](#keyboard)
- [Phones and offline use](#phones-and-offline-use)
- [Questions](#questions)

## Boards

![The list of boards](screenshots/boards.png)

The first page lists your boards, the one that changed last on top. **New board** asks for a name and the columns to start
with. All of them can be changed later.

| Template | Columns |
|---|---|
| Basic | To do, In progress, Done |
| Software team | Backlog, Ready, In progress, Review, Done |
| Requests | New, Working on it, Waiting for reply, Closed |

The menu at the end of each row exports, copies or deletes a board. Deleting a board cannot be undone, so the question
before it offers an export. A copy is a board of its own: it no longer merges with the original.

*Open an example* is there as long as you have no boards. It opens a board of a web shop with two months of history, which
is the board in these pictures.

## The board

![A board](screenshots/board.png)

- **Move a card** by dragging it, to another column or to another place in the same one. The order in a column is yours, so
  put the most important task on top.
- **Move a column** by the dots in front of its name.
- The **number next to a column name** is how many tasks it holds. `3 / 4` means three tasks with a limit of four.
- A card shows its labels, a priority that is not normal, the due date, how far the checklist is, the number of comments,
  and who works on it. A date that has passed says *overdue*, unless the task is done.
- The arrows at the top right **undo and redo**, up to a hundred steps. Leaving the board, also for the flow page, clears
  the steps. On a phone there is only undo.

Every change is saved at once, and a text as soon as you leave its field. If the browser refuses to save, a warning stays on the page until it worked.

## Tasks

**Add task** at the bottom of a column takes a title. Press Enter and the field is ready for the next one. If you paste a
list, each line becomes a task.

![An open task](screenshots/task.png)

Click a card to open it:

- The **title** and the **description** can be edited in place. Enter or a click elsewhere saves the title. In the
  description, Enter starts a new line, and *Done* or Ctrl + Enter finishes. Web addresses become links.
- The **checklist** splits a task into steps. The card shows how many are done.
- **Comments** can be answered, edited and deleted. Choose who you are under *People* first, and they carry your name. A comment
  that you did not send stays in its field, also when you close the task, until you close the tab.
- **History** lists when the task came into which column.
- The address of an open task can be kept as a bookmark. It works only in a browser that has the board.

**Archive** takes a finished task off the board but keeps it, and it still counts on the flow page. *Archived tasks* in the
menu of the board lists them and puts them back. **Delete** removes a task with its comments and history. Undo brings all of
it back.

## Columns and limits

![The settings of a column](screenshots/column.png)

The menu of a column edits, moves, archives and deletes. Two settings are worth a thought:

- **Tasks in this column are** *waiting to be started*, *in progress* or *done*. The names of columns are up to you, so this is how
  the flow page knows when work starts and ends.
- **Limit** is the most tasks that should be in the column at once. Above it, the column says *over limit*, but it does not
  stop you. A limit is the simplest way to finish things before new ones are started. The number of people plus one is a
  good first try.

When you delete a column that has tasks, you choose where they go.

## People and labels

**People** in the menu of the board, or a click on the round initials, lists who tasks can be given to. These are names, not
accounts. Mark which one is **me**: your comments and moves then carry that name. This choice stays in your browser and is
not part of an exported board.

**Labels** group tasks across the columns, for example by kind of work or by customer. Each has a name and one of eight
colors. The name is always written next to the color.

## Finding tasks

![A board with a filter](screenshots/filter.png)

Search looks for every word in the titles and descriptions. The filters for person, label and due date narrow it further,
and the line next to them says how many tasks are left. The numbers next to the column names still count all tasks.

You can drag cards while a filter is on. The tasks you do not see keep their order.

## Working with others

Without a server, a board travels as a file:

1. Choose **Export to share or back up** in the menu of the board, and send the file to a colleague by e-mail, chat or a
   shared folder.
2. They choose **Import** on the first page. Now both of you have the board and can work on it at the same time.
3. When you want to bring the copies together, they export theirs and you import it. Then send yours back.

![The question before an import](screenshots/merge.png)

The app sees that you already have this board and shows what your copy would get: how many tasks, and whether the name,
columns, people or labels change. **Merge the changes** keeps the work of
both sides. **Add it as a separate board** leaves yours as it is.

An example of what a merge does:

![Two people change a board and merge it](diagrams/merge.png)

- If you changed the title and your colleague moved the card, both changes stay.
- If both of you changed the same thing, the later change wins.
- What one of you deleted is gone for both, unless the other changed it after that.

It does not matter who imports first, and importing the same file twice does no harm. The rules are explained in
[Data and merging](data.md#how-two-copies-are-merged).

Some things to know:

- An import cannot be undone with the undo button. Export your copy first if you are not sure.
- The later change is found by the clocks of your computers. If one of them is wrong by an hour, its changes look an hour
  older or newer.
- The people of a task, and its labels, count as one thing. If both of you change the people of the same task, the later
  list wins.
- The file has everything in it: all tasks, comments, names and the archive. Send it only to people who may read that.

## The flow page

**Flow** at the top of the board answers questions that the board itself cannot: how long do our tasks take, are we getting
faster, and what is stuck? There is nothing to fill in. It comes from the moves of the cards.

![The flow page](screenshots/flow.png)

A task starts when it first comes into a column for work in progress, and it is finished when it comes into a column for
finished work:

![When a task starts and ends](diagrams/flow.png)

| What you see | How to use it |
|---|---|
| **Finished in the last 30 days** | How much gets done. Compare it with how much is waiting |
| **In progress now** | More tasks at once means that each one takes longer |
| **Half of the tasks take at most** | What is typical, from the tasks finished in the last 90 days |
| **85% of the tasks take at most** | A promise you can keep. If someone asks how long a new task will take, say this number |
| **Tasks by stage** | How many tasks were waiting, in progress and done, for the last 60 days. If the band in the middle gets wider, more is started than finished |
| **Finished each week** | The last 12 weeks. The more even the bars are, the better you can plan |
| **In progress, oldest first** | Tasks that already take longer than 85% of the finished ones are marked. Ask about these first |

The numbers say little until ten or so tasks are finished. If you change what a column means, the page counts
its past moves by the new meaning. Moves into a column that was deleted are no longer counted. Each chart can be shown as a table.

## Backups

Your boards are in the storage of this browser, on this computer. They are gone if you clear the data of the site, and
some browsers clear it themselves when you have not opened a site for a long time.

**Back up all boards** on the first page writes all of them into one file. To restore it, or to move to another computer,
import the file there. The app reminds you when the last backup is older than two weeks.

**Export as a table (CSV)** in the menu of the board makes a file for Excel or another spreadsheet, with one line for each
task. It cannot be imported again, so it is not a backup. If Excel puts everything into one column, it expects semicolons
because of the language of your computer. Open the file with *Data > From Text/CSV* then, and choose the comma as delimiter.

## Keyboard

Go from card to card with Tab. On a Mac, use Cmd instead of Ctrl.

| Keys | What happens |
|---|---|
| N | New task in the first column |
| / | Search |
| Ctrl + Z, Ctrl + Shift + Z | Undo, redo |
| Enter | Opens the selected card |
| Space | Lifts the selected card. The arrows move it, Space drops it, Esc puts it back |
| Esc | Closes a dialog. In a field you have changed, it takes the change back first |
| ? | Shows this list |

In a list, the arrows and the first letters of a name find an entry, Enter chooses it and Esc closes the list. In the
calendar, the arrows go to another day, Page Up and Page Down to another month, and with Shift to another year.

A column moves the same way: select the dots in front of its name and press Space.

With the screen reader NVDA, Space opens a card like a click. Switch to focus mode first (NVDA + Space) to lift it, or open
the task and choose another column.

## Phones and offline use

<img src="screenshots/phone-board.png" alt="A board on a phone" width="30%"> <img src="screenshots/phone-task.png" alt="A task on a phone" width="30%"> <img src="screenshots/phone-flow.png" alt="The flow page on a phone" width="30%">

On a phone, swipe sideways to see the other columns. Hold a card for a moment to lift it, then drag. You can also open it
and choose another column. Each device has its own boards, so export and import to bring them to your phone.

After the first visit the app works without a network. Most browsers can also install it (*Install app* or *Add to Home
Screen* in their menu), and then it opens in its own window. A new version that is already loaded starts when you
open the app. In a tab that is open, the app says so and waits until you choose **Reload**. Other tabs with the app stay as
they are and ask on their own.

*Colors* at the bottom of the first page switches between light and dark.

## Questions

**I opened the app in another browser and my boards are not there.** Each browser has its own storage. Export the boards in
the first one and import them in the other.

**Can I send a colleague a link to a board?** No, the link leads to a board that only your browser has. Send the exported
file.

**It says that the browser does not let the app store anything.** This can happen in private windows, or when the data of
sites is blocked. Use a normal window.

**It says that a file comes from a newer version.** The page that you have open is older than the one the file was made with.
Reload it, and import again.
