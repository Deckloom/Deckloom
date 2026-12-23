# Deckloom

**Same chapters. Different audience. New talk.**

Deckloom turns a folder of plain Markdown files into presentations you can run offline in your browser. Reuse chapters across talks, drag them into order, and let Deckloom fit images and videos to each slide.

**[Open Deckloom](https://deckloom.github.io/Deckloom/)** · **[Download from the homepage](https://deckloom.github.io/)** · **[Try the interactive demo](https://deckloom.github.io/demo/)**

![Drag an image and a video into the Markdown editor and see them fit the slide in the live preview](docs/drop-media.gif)

## Why I built Deckloom

I used reveal-md and reveal.js because I liked writing slides in Markdown. But every time a photo spilled off a slide, I found myself tweaking things like `height: 80vh`. Then I’d add a heading or switch screens and have to adjust it again.

I built Deckloom as a modern replacement for reveal-md in my own workflow. I wanted to drop a photo into the editor and keep writing. Now I drag an image from my presentation folder into the Markdown pane. Deckloom inserts the relative path and fits the image into the space available, keeping its proportions.

Every time I switched laptops, I had to look up how to install reveal-md all over again. I wanted to take my presentation to another computer and just open it. Deckloom is a single HTML file. I can copy it along with my presentation folder to a Windows, Mac, or Linux laptop, open it in a browser, and present offline without installing anything.

I also reuse chapters across talks. Keeping one Markdown file per chapter means I can fix a mistake once and every presentation that uses it gets the correction.

## Get started

Open only trusted presentations. A Markdown file can contain embedded HTML and load external media.

![Create a folder and write your first Markdown slide](docs/create.gif)

Double-click **Deckloom.html** and choose **Open folder**. A folder with saved presentations opens in the Library. A plain folder of Markdown chapters opens directly. Deckloom runs locally in your browser.

To build the portable app from source on Linux or macOS, run `python3 build.py --standalone Deckloom.html`. On Windows use `py build.py --standalone Deckloom.html`. This produces one file without demo content.

On the first launch with an empty viewer, follow the floating **Quick tutorial** to find **Open folder**, the chapter sidebar, and **Map**. Choose **Skip** or press **Escape** to dismiss it. Reopen it from **Quick tutorial** in the sidebar.

## Present your own Markdown

![Drop the folder into Deckloom](docs/dropin.gif)

The browser may call folder selection an “upload” and count all files in the folder and its subfolders. Deckloom processes them locally. It reads top-level Markdown chapters and resolves the local media they reference.

1. Put each chapter in its own UTF-8 `.md` file directly inside one folder. Put images, video, audio and captions in that folder or its subfolders.
2. Open **Deckloom.html**, click **Open folder**, then choose the chapter folder. The browser asks you to select the folder so the viewer can read its files locally.
3. Edit your chapters in your usual editor. Choose the folder again to load your changes.

Files start in natural filename order. Prefix names with numbers to set the initial order. Drag the dotted handle beside a chapter to move all its slides. Keyboard users can focus a handle and press Up or Down. The viewer remembers the order in the current browser when local storage is available, using the folder name. To carry an order to another computer, use numbered filenames.

## Refresh after editing in VS Code

Save your Markdown in VS Code, then click **Refresh** beside **Open folder**. Deckloom rereads chapters and media and keeps your current talk, order and slide when possible. Save any pending Deckloom edits first. Some browsers ask you to select the same folder again. Refresh also finds new chapters for the Library. Use **Open folder** for a changed index. Reloading the browser starts a new session.

## Adjust media padding

In **Settings → Appearance → Media padding**, choose a percentage of the shorter screen side (default 3.5%) or a pixel value. This controls the space around full-slide media and video players. Switching units converts the value for the current screen. Deckloom limits large values on small screens to keep the media visible.

## Organize chapters in folders

Deckloom finds Markdown chapters in the folder you open and its subfolders. In **Library → Edit current chapters**, expand a folder or search across folders. Files at each level come before subfolders, in natural order (2 before 10). Saved presentations keep their own order. New chapters are available to add.

Media paths are relative to each Markdown file. For example, `Lessons/intro.md` can use `![Map](../images/map.png)`. Automatic discovery skips hidden directories, `node_modules`, Deckloom indexes and setup exports.

## One Markdown playlist per presentation

Open the folder containing both `presentations/` and `chapters/`. Deckloom treats each Markdown file directly inside `presentations/` as a separate talk. Existing presentations from `deckloom-index.md` can stay alongside them. Give every talk a unique name.

For example, save this as `presentations/Quick math.md`.

```markdown
---
name: Quick math
theme: Pale Sage & Pine
---

# Welcome to math

---

!include chapters/Addition.md

---

# Any questions?
```

Use one `!include` line per shared chapter, with its path from the folder you opened. Each chapter can appear once per talk. Use `---` to separate presentation-only slides. Inline media paths are relative to the playlist, such as `../images/intro.jpg`. Included chapters retain their own media paths and slide breaks.

In **Library → New presentation**, check **Separate Markdown playlist**. Use **Add a presentation-only slide** for a custom opening, transition or ending. Add shared chapters and drag the rows into order. Choose **Save playlist**. If your browser downloads the file, put it in `presentations/`. Reopen the parent folder to discover new playlists.

After changing the Map, use **Library → Edit current chapters → Save playlist**. Saving an inline slide writes the whole playlist. Saving an included chapter edits the shared file for all talks. Deckloom can add a `deckloom:` line in front matter for settings, hidden chapters and bookmarks. Keep that line when editing by hand.

## Choose or build a presentation

![Switch between presentations in the Library](docs/share.gif)

**Library** sits beside **Map**. Each presentation shows the first visible slide, chapter order and slide count. **Open** resumes the saved position. **Present** starts at the first visible slide. **Arrange** changes which chapters belong to that presentation.

1. Choose **New presentation** and give it a name.
2. Drag chapters into the list or choose **Add chapter**. Use ↑ and ↓ to reorder. Removing a chapter here leaves its Markdown file and other presentations alone. Use **Map** to change nesting.
3. To keep all presentations in one index, uncheck **Separate Markdown playlist** and choose **Save to index**. Save `deckloom-index.md` at the root of the folder you opened. If your browser downloads an index instead, replace the previous index there with the new one. The index stores references and settings. Save edits to the Markdown files separately.
4. Open that folder again to choose among your presentations. The Library also finds new Markdown files in subfolders too, even if no saved presentation uses them yet.

Expand **Used in** to see where a chapter is shared. Saving an edit to that file updates every presentation that uses it. You can search by name, filename or optional metadata. For example, the following chapter has an estimated duration of five minutes.

```yaml
---
name: Equal shares
tags: [math, exercises]
difficulty: beginner
duration: 5
---
```

Duration is an estimate for planning. When only some chapters have a duration, the Library shows a lower bound.

## Share Markdown between presentations

![Edit a chapter shared by two presentations](docs/correct.gif)

Use **Save presentation as…** to create named presentations in the folder index. To define presentations manually, place a file named `chapterbook.json` in the folder you select. Give each talk a name and an ordered list of chapter paths, using forward slashes.

```json
{
  "Morning lesson": ["shared/Introduction.md", "History.md"],
  "Afternoon workshop": ["Practice.md", "shared/Introduction.md"]
}
```

Open that folder once and use **Presentation** in the header to switch talks. A shared file appears wherever you list it. Media paths resolve relative to the Markdown file. The editor carries successful edits to a shared chapter across talks in the open session. Use **Download .md** to keep an edit on disk. Each talk keeps its own local outline, bookmarks and named versions. **Export presentation** packages the selected talk. Without a manifest or named presentations, the viewer uses all top-level Markdown chapters.

## Chapter names and slide breaks

![See where chapters and media belong](docs/folders.gif)

Add the following front matter at the very top of any chapter. The sidebar displays the value of `name`. Files without a name use their filenames.

```yaml
---
author:
date:
name: The offerings
separator: "^\n\n\n"
verticalSeparator: "^\n\n"
revealOptions:
  transition: none
---
```

You can put the separator settings just in the first file. Later files can use a header with only `name`. Both kinds of break become successive pages within the same chapter. In older decks saved with automatic separator detection, you can also use a line containing `---` or `--` between slides. Code fences preserve blank lines and separators inside code examples.

## Fragments and media

Place a Reveal-style element comment directly before each paragraph you want to reveal.

```markdown
# Who speaks when Kael falls silent?

<!-- .element: class="fragment" -->
One successor tells the circle about a dream.

<!-- .element: class="fragment" -->
Another proposes inventing a divine instruction.
```

In **Slides**, Space, Down or the Next button reveals one line, then advances the page. Up steps backward. Left and Right jump between chapter and subchapter openings. In **Scroll**, the whole deck flows vertically with fragments visible. Use the sidebar in either view. Dense pages can scroll within the slide. The chapter menu collapses on narrow screens.

Use ordinary Markdown for media. The viewer recognizes image, video and audio paths. A linked poster image becomes a video with a preview.

```markdown
![Valley map](media/valley.webp)

![Interview](media/interview.mp4)

[![Watch the trailer](media/poster.jpg)](media/trailer.webm)

![Narration](media/voice.mp3)
```

Existing HTML video, audio, source, track and iframe embeds also render. Remote embeds need connectivity and a host that allows embedding from a local page. Local media playback depends on the browser's codec support. Keep media paths relative to the selected folder and use forward slashes.

The theme picker shows all 25 palettes with emoji, paper colors and accent swatches. Headings, images, paragraphs and fragments need no authored layout or style tags. The viewer also reads the slide background, opacity, size and class directives used in the supplied example.

## Test a local build

The build uses the Python standard library. The bundled Marked parser's license is in **src/vendor/marked-LICENSE.md**. With Node.js, Playwright and its Chromium browser installed, run `node tests/library-media.cjs Deckloom.html` to check the folder picker, index round trip, missing references and media report with temporary files.

## Find a slide during questions

![Find a slide and return to your place](docs/return.gif)

Press `/` or use **Search slide text** in the sidebar. Type part of a chapter name, slide heading or phrase from the slide body. Body matches include a highlighted snippet. Press Enter for the first result or click the slide you want. After jumping, **Return to talk** takes you back to your original slide and reveal step, even if you visited several chapters during the question.

## Hide the sidebar and show progress

The ☰ button toggles the chapter sidebar. **Presentation view**, beside the navigation arrows, gives the slide the full viewer area and hides the sidebar, menus, footer and progress bar. Press Escape to return, or tap the slide and choose **Exit presentation view**. The bottom progress bar tracks the current page in both Slides and Scroll. On a fragment slide, the separate reveal counter shows how many lines you have revealed.

## Bookmark a slide

In **Presentation view**, hover at the top edge for **Chapters** or the bottom edge for **Slides**. The bottom strip highlights the current slide. While browsing it, Left and Right move one slide backward or forward, skipping fragment steps. Scroll the wheel over either strip to browse horizontally. Click a thumbnail to jump there. The strip stays open during navigation and closes one second after the pointer leaves. Returning to the strip cancels dismissal. Each strip slides toward its screen edge as it closes. Drag the bottom edge of Chapters or the top edge of Slides to resize its previews. Each size lasts for the current session. Escape dismisses the strip.

Click **Bookmark** beside **Presentation view**, or press **S** in the presenter window. Each bookmark gets a random ribbon color. Choose the pencil beside it in either bookmark list to enter a name. Clearing the name restores its slide label. Choose a saved slide under **Bookmarks** in the sidebar to return to its saved reveal step. In Scroll view, saving records the fully revealed slide. Click **Bookmarked** on the slide to remove it. Bookmarks persist in this browser when local storage is available and follow slides when chapters are reordered.


## Transfer a presentation setup

In the chapter sidebar, choose **Export setup** to download `deckloom-setup.md`. It stores chapter filenames in presentation order, bookmarks and their reveal steps, the current slide and reveal step, the theme, and Slides or Scroll mode. Keep the file alongside your chapters. Chapterbook skips setup files when it scans a chapter folder.

On the other computer, open the same chapter folder, then click **Restore setup** and select the exported Markdown file. The chapter Markdown and media travel separately. Restore matches chapters by filename and slides by heading and occurrence. It keeps added chapters after the saved order and reports missing chapters or bookmarks.

## Hide chapters for a talk

![Hide an optional chapter without deleting it](docs/hide.gif)

Drag a chapter by its dotted handle into **Hidden** in the sidebar, or use its trash icon. Overview, Slides, Scroll, search and page counts follow the visible chapters. Open **Hidden (Trash)** and click a chapter to expand its slide titles in the left pane. Click any title to preview that slide. Click outside to collapse the preview. Right-click the hidden chapter and choose **Restore chapter**, or drag its handle back into the chapter list. Bookmarks in hidden chapters reappear when you show them. The viewer remembers hidden chapters locally and includes them in **Export setup**.

## Organize subchapters

Drag a chapter's dotted handle onto the middle of another chapter. A highlighted outline marks the new parent. Drop at a row's top or bottom edge to make the chapter a sibling. To promote a subchapter, drop it at its parent's bottom edge. With the handle focused, Right nests under the preceding sibling, Left promotes one level, and Up or Down reorders siblings.

The triangle folds a branch in the sidebar. Presentation order follows each chapter and then its descendants. Moving or hiding a parent moves or hides its whole branch. The Overview groups subchapters beneath their parents, and setup export and restore preserve the hierarchy.

## Move several chapters together

![Drag chapters into a new order](docs/order.gif)

Ctrl-click chapters (⌘-click on Mac) in Map or the sidebar. You can also drag across several rows to select them. Right-click a selected chapter title or folded Map cover and choose **New presentation from selection…** to start a talk with those chapters. Expand a chapter to select individual slides. Drag any selected chapter’s dotted handle. Drop on a chapter’s center to nest the group, at either edge to place it beside that chapter, or in **Hidden** to skip it. The group keeps its outline order. Selecting a parent and one of its descendants moves the whole branch once. Dragging an unselected chapter’s handle moves that chapter on its own.

## Speaker notes and standalone export

At the end of a slide, write `Note:` on its own line, then your speaking cues in Markdown. For longer notes with blank lines matching your slide separators, enclose the notes in a single `<!-- notes: ... -->` comment. Choose **Present ▾ → Presenter window** and move that window to your own display. It shows previews of the current slide, next reveal and next slide, running time and notes. Use Space to reveal a fragment or advance the slide. A− and A+ adjust your notes privately.

Choose **Save & export → Editable presentation → Download private copy** to download a single HTML file. It opens at the saved slide with your theme, outline, hidden chapters and bookmarks. The export includes all chapter sources, speaker notes, and referenced local media. Notes are private on the audience screen, but anyone with the HTML file can open its presenter window. Remote embeds and externally hosted images still require a connection.

## Named versions and rehearsal timing

Open Save & export in the sidebar, choose Save presentation as… and enter a new name. Save deckloom-index.md in the presentation folder. Reopening the folder restores the named presentations in the Presentation menu. Use **Save & export → Static HTML** or **PDF slides** to share a finished talk. For PDF, choose Save as PDF in the print dialog.

Choose **Present ▾ → Rehearse**, then present normally. Choose **Finish rehearsal** in that same window for total time, chapter totals and individual slide times. Time spent revealing fragments and revisiting slides counts toward the same slide. The latest finished report stays available under Rehearsal for that deck. Times are elapsed wall time, so finish the run before taking a break.


## Chapter transitions and typography

![Preview and switch themes](docs/themes.gif)

![Preview a transition in Settings](docs/motion.gif)

Open **Settings → Transitions**. **Main chapters**, **Subchapters**, and **Ordinary slides** each have an **Element entrance**. For a dramatic chapter opening, choose **Fly in from screen edges** under Main chapters and **Fly in** or **None** under Ordinary slides. The screen-edge effect brings headings, paragraphs, pictures, and list items in from different random directions. Under **Fragment reveals**, pick a separate effect or choose **Use slide entrance**. Preview the reveal in the dialog. Choose **Use ordinary slide setting** to share an entrance. **Preview** plays the chosen section’s settings on the current slide.

Main chapters also have a **Chapter transition** for the whole slide. Subchapters keep their backgrounds stationary and animate the content with their selected element entrance. Subchapter settings apply when moving between nested chapter files in one tree or across a subchapter separator. Each section has its own **Animation speed**. Ordinary slides default to a fast fade-in. Subchapter content flies in at normal speed. New presentations use a slow zoom with fly-in from screen edges for main chapters and fragment reveals. Scroll view and the device’s reduced-motion preference suppress these animations.

Open **Settings → Appearance** in the left sidebar and use **Customize selected theme** to set its slide font, bold weight, bold color, and underline or glow effect. Set **Slide background** to choose a solid color for ordinary slides and their overview thumbnails. Slides with their own background image or color keep it. **Use theme background** restores the original theme artwork. **Reset typography** restores the font and bold defaults. Both customizations travel with the folder index.

## Open a folder with its saved index

Choose **Export index** and place the downloaded **deckloom-index.md** directly in the folder selected with **Open folder**. On the next open, Deckloom reads it automatically, including chapter order, nesting, hidden chapters, bookmarks, position, transitions, and typography. Export again to keep later changes. For a folder with **chapterbook.json**, switch to each talk you want to configure before exporting; the index keeps settings under each talk’s name. **Export setup** and **Restore setup** remain available for manually loading a single arrangement.

## Zoomable slide map

![Open the chapter Map](docs/openmap.gif)

Open **Map** to browse the visible top-level chapters along a path that alternates direction on each row. Each chapter shows its first slide. Expand its heading to see nested chapters and slide previews. Drop selected chapters on a path arrow to insert them there. Click a chapter card to unfold or fold it, or use **Jump to topic** for a heading-only slide. Drag to box-select items. Alt-drag, middle-drag or swipe to pan. Roll the mouse wheel up or down to zoom around the pointer from 35% to 200%. The **−** and **+** controls and keys also zoom. The outlined thumbnail marks your current slide. Select a thumbnail to present it, or press Escape to return.


## Images and videos with text

Small images and videos scale up to the width available beside or below the text. A short slide with a heading and one separate media block uses two columns on wide screens. On narrow screens the blocks stack in Markdown order. Media stays within the slide’s height limit and keeps its proportions.

A single video with text gets the full slide width, with a small margin. Its title and other text take their natural height and the player fills the remaining space. This also applies to the Markdown split preview.

In the sidebar, **Video autoplay** offers **Off**, **With sound**, and **Muted** for native video files. It starts the first visible video on the active slide and pauses it when you leave. The browser may require a click for playback with sound. Use the player controls in that case. The setting is remembered locally and included in talk setups and exports.

## Typewriter speed on one slide

Add `<!-- .slide: data-typewriter-speed="fast" -->` above the slide to change its Typewriter entrance and Typewriter fragments. Use `fast`, `normal`, `slow` or `off`. Disabled animations and reduced motion still take priority.

## Text feathering on one slide

Use **Slide settings → Text feathering** or place `<!-- .slide: data-text-feather="8" -->` above the slide. The value controls text shadow blur from 0 to 24 pixels and works with columns, standalone images and backgrounds.

## Side by side in Markdown

Put `<!-- column -->` on its own line with one blank line on each side.

```markdown
## 5 minutes
Show the idea.

<!-- column -->

## 30 minutes
Try it together.
```

Swap the blocks to switch sides. Add another separator for a third column. Each column accepts text, lists, images, videos and fragments. Columns wrap or stack in source order when space is tight. No slide class is required.

## Media-only slides

![Choose how videos start](docs/playback.gif)

Put an image or video on its own slide for a centered, near-full-slide view. Small images scale up and keep their aspect ratio. Multiple items share the available space. Chapter names appear in navigation; only authored content appears on slides.

## Full-slide background images

Place a Reveal-style slide comment immediately above the heading. The image fills the slide and `glow-slide` centers the text over it with a soft shadow. The optional local demo uses this treatment on The founding, The shrine and The successor.

```markdown
<!-- .slide: data-background="media/valley.webp" data-background-size="cover" data-background-opacity="0.6" class="glow-slide" -->
# A whole faith begins in one valley.
```

With `cover`, a narrow screen crops the edges of the image. Use `contain` when the entire image should be visible. Fragment comments work on background slides too.

## Edit raw Markdown

![Open the Markdown editor beside the preview](docs/openedit.gif)

Click **Edit** beside **Slides** to edit the current chapter alongside its slide preview. On narrow screens the editor sits above the preview. The editor follows chapter navigation and includes front matter, Reveal comments, media references and speaker notes. Changes update this session and its standalone HTML exports. **Download .md** saves the current chapter with its original filename. Use that download to replace your source file if you want to keep the changes after reloading.


## Keyboard shortcuts

| Key | Action |
| --- | --- |
| M | Open or close the chapter Map |
| F or P | Enter or leave Presentation view |
| S | Switch between Slides and Scroll |
| B | Add or remove a bookmark at the current slide |
| E | Open the Markdown editor, or close it when focus is outside the text field |
| / | Search the presentation |
| Space or Down | Next reveal or slide |
| Shift+Space or Up | Previous reveal or slide |
| Left or Right | Jump backward or forward to a chapter or subchapter opening |
| + or − | Zoom while Overview is open |
| Esc | Dismiss Overview or the carousel, or leave Presentation view |

Letter shortcuts are inactive while typing or interacting with a form field or media control.

## Slide details and navigation

Drag the divider at the right edge of Chapters to resize it. You can also focus the divider and use the left and right arrow keys. This browser remembers the width.

Open **Slide settings** for the current chapter, slide position, and speaker notes. To turn a standalone Markdown image into the slide background, select it in Slide settings and choose **Use as background**. Clicking the image in Markdown split view selects it in Slide settings. Choose **Fill slide** or **Show whole image**, adjust **Dim behind text**, or enable **Crisp pixel edges**. Background text is centered. Use **Download .md** in the editor to keep the updated chapter.

In **Map**, use **Locate chapter** to open its branch, or type part of a slide heading, chapter name, or slide text into **Find a slide**. Selecting a result goes straight to the slide. Each chapter keeps its opening slide visible when folded. Expand it to see the remaining slides grouped by the Markdown separators. With the default blank-line syntax, two empty lines advance one slide and three start a subchapter. The wheel zooms around the pointer and Alt-dragging pans the map.

In Markdown split view, the shaded source range tracks the active slide. Scroll freely in the source, or click a slide’s text to move the preview. Advancing the preview brings its Markdown into view. Paste or drop an image or video from the open presentation folder to insert a media link relative to the chapter file. Select words and use the formatting toolbar for bold, italic, strike, inline code, headings, lists, quotes, or a reveal fragment. After applying bold, the words remain selected so **Add fragment** can reveal them in the theme accent color.

For an image background, open **Slide settings → Text feathering** to soften the shadow around the text. Hover or keyboard-focus a theme to preview its typography and accent colors. Click to keep it.

**Save** writes the chapter directly in browsers that offer a local file picker. With an imported deck, choose the original chapter on the first save. Subsequent saves reuse that file during the session. For an embedded deck, choose a destination. **Download .md** is available across browsers.

In the Markdown editor, select text and right-click (or press **Shift+F10**) to open its formatting menu. Choose **Bold fragment** to reveal the selected words in bold on the next step. Under **Slide settings → Background image**, **Restore as slide image** puts the picture back into the slide. New conversions retain the original Markdown image text, position, alt text and optional title.

## Progress, deck counts, and online presenting

Open **Progress display** in the sidebar for a page counter, percentage, or hidden counter. The progress bar has its own switch. Enable **Also show in presentation view** to include your chosen indicators while presenting. Export the setup or folder index to keep these choices.

Open **Map → Media check** for counts of visible chapters, slides, images, videos, audio players, embedded frames and fragments. Counts include repeated media appearances and slide background images. Hover over controls for help.

For online presenting, choose **Present ▾ → Presenter window**. Share only the main Deckloom tab or window in your meeting software. Your separate presenter window shows speaker notes, the current slide, the next reveal and the next slide together. In audience view the main tab shows the current slide, suppresses the top-edge chapter strip and ignores overview shortcuts. Stop sharing before choosing **End audience view**. If the private window has already closed, Escape exits audience view from the main tab.

In the **Presenter window**, choose **Start rehearsal** to see a live total and time spent on the current slide. Choose **Finish rehearsal** there to review times by chapter and slide. A run started from the presenter window keeps its timer and report in that window.


## Build several talks from the same chapters

![Create a presentation from selected chapters](docs/newtalk.gif)

Open Save & export in the sidebar, choose Save presentation as… and enter a new name. Save deckloom-index.md in the presentation folder. Reopening the folder restores the named presentations in the Presentation menu. Use **Save & export → Static HTML** or **PDF slides** to share a finished talk. For PDF, choose Save as PDF in the print dialog.


## Presentation and chapter covers

In **Library**, click the image icon on a presentation card to choose a cover. To change a chapter cover, choose **Arrange**, add the chapter if needed, then click the image icon on its card. Choose a picture from the open folder and select **Save to index**. If the browser downloads `deckloom-index.md`, put it in the presentation folder. The index stores paths relative to that folder.

To give a chapter a shared cover across talks, add `cover` to its Markdown header. This path is relative to the chapter file.

```markdown
---
name: Field notes
cover: media/forest.avif
---
```

A choice saved in the library overrides that header for one presentation. Select **From Markdown** to use the shared image again, or **First slide** to show the original preview. If there is no cover, Deckloom uses an illustrated background for presentations and text-only chapter previews.

Covers appear in the library, folded chapter map, sidebar previews and top chapter strip. Expanding a chapter on the map shows its actual slides. Covers never add slides or replace the backgrounds your audience sees.

## Preparing and sharing a talk

![Check media and slide layout](docs/check.gif)

Press **Ctrl+K** or **⌘K** to find slides and commands. Press **?** for shortcuts and the quick tutorial. Under **Chapters**, the **…** button opens chapter previews and visibility controls.

If a formatting comment has an unclosed quote, Deckloom skips that comment and leaves your Markdown untouched. Click the warning beside **Slide settings** or open **Map → Media check** to find affected slides and source locations.

### Export privacy

![Choose an export format and privacy options](docs/export.gif)

**Save & export** lists what each format includes before you download. Static HTML, PDF slides, student worksheets and audience handouts exclude speaker notes, hidden chapters and bookmarks. Clear **Include reveal content** to remove fragments even if you have already shown them. **Student worksheet** starts with this option off and adds writing space. Check ordinary text, solution slides, links and media for answers before sharing.

An **Editable presentation** contains the original Markdown, hidden chapters and notes. Treat the editable HTML as private. Index and setup files contain file references, settings and bookmarks.

### Tools

- In **Present ▾ → Presenter window → Private slide lookup**, type a phrase and select a result to preview it privately. **Show to audience** jumps to that slide. **Return to talk** restores the original slide and fragment.
- **Map → Media check** checks visible slides automatically. It decodes local images, backgrounds and posters, tests audio and video startup silently in the current browser, and checks caption tracks. It flags online sources separately. It checks overflow at the current window size, 1280 × 720 and 1024 × 768. Choose a result to jump to the slide, **Edit slide** to fix its Markdown or **Show on Map** to highlight affected slides. Use **Run again** to repeat the checks. The startup check cannot detect damage later in a recording or confirm that an online service will work at your venue.
- Under **Save & export → Audience handout**, save a printable HTML reading copy with visible chapters in talk order and fragments revealed by default. It includes local images and playable media. Online embeds become links. Speaker notes, hidden chapters and Markdown sources are omitted.
- Choose **Undo chapter move** in the sidebar to restore order, nesting and visibility. Each history keeps the last 50 actions for the current editing session.

For a Markdown slide with a heading and one illustration, use `<!-- .slide: class="split-left" -->` or `<!-- .slide: class="split-right" -->` above the heading to choose the illustration's side. Both layouts stack at phone widths.

Deckloom starts with **Pale Sage & Pine** on first use. In the theme menu, **Customize selected theme → Default background image** accepts a local image for ordinary slides and previews it behind the text. Slide-specific backgrounds take precedence. The viewer keeps a scaled copy in the browser and includes the image in exported setup and index files. Choose **Remove image** to return to the theme paper.

To animate an object between consecutive slides in one chapter, give both slides the same `data-motion-pair` in their slide directives. Put `<!-- .element: data-id="red" -->` immediately before the object on both slides, and position the two copies with slide classes. Use a distinct identifier for each moving object. Next and Previous animate between positions. Scroll view, reduced motion and animation speed Off show the layouts directly.

## Choose your Markdown slide breaks

Open **Settings → Slide breaks**. **Markdown (---)** uses a line containing `---` for the next slide. In **Empty-line counts**, choose the number of empty lines for the next slide and, optionally, a larger number for a new subchapter. Choosing **2** and **3** reproduces the blank-line convention. **Custom marker lines** lets you type literal markers such as `+++` and `===`. Leave the subchapter field empty for a flat sequence. Code fences preserve examples of the markers.

Choose **Apply slide breaks** to reparse the current talk. Explicit formats override separator fields in the Markdown. The viewer remembers the choice per talk, and Export index, Export setup and Export presentation carry it to another computer. Changing the visual theme does not change the format.

### Export selected chapters and slides as Markdown

In **Map** or the chapter sidebar, drag a selection box or Ctrl-click (⌘-click on Mac) chapter headings to select whole chapter files, or slide thumbnails to select individual slides. You can mix both. Right-click a selected item, choose **Export as new Markdown file…**, enter a filename, and download the new chapter. Slides appear once in presentation order. The chapter-only slide map also supports exporting its selection in the displayed order.

The download contains Markdown, including slide directives, fragments, and speaker notes. Media references retain their original paths. Place the new chapter beside the source chapters so its relative links resolve, or adjust the paths if combining chapters from different directories.

### Reorder slides within a chapter

Open **Edit → Reorder slides**. This opens an Overview of the current chapter. Follow the numbered slide previews, zoom with the wheel, and drag a handle onto an arrow to insert slides there. Ctrl-click (⌘-click on Mac) to move several together, or select a preview and choose a position. **Apply to Markdown** updates the chapter source and preview. Notes and fragment directives travel with their slide. Slide and subchapter separators stay in place. Choose **Save** to write the chapter file, or **Download .md** to keep a copy. Talks that use this file will read the same slide order.

### Presenter window and continuing a lecture

Choose **Present ▾ → Presenter window** for a private dashboard with rendered previews of the current slide, next reveal and next slide, notes, and running time. The clock starts when you open the dashboard. Share the main presentation window with your audience.

Choose **Bookmark this place** to remember the current slide and fragment step for this talk. Reopen the talk in the same browser and choose **Resume bookmark** in the presenter window.

## Future development

**Multilingual chapters (proposal).** Keep the primary language in ordinary Markdown so existing presentations and Markdown previews show it naturally. Authors could add translations in separate HTML comments immediately after a visible block, sharing the same media and slide order across languages.

```markdown
There are **two** apples.
<!-- .element: class="fragment" -->
<!-- lang: fi
Omenoita on **kaksi**.
-->
```

A Deckloom language picker would substitute the translated block and fall back to the original when a translation is missing. The parser should preserve Reveal’s `.slide:` and `.element:` directives, keep fragment timing attached to the translated block, and exclude blank lines inside translation comments from slide-break counts.

## Reveal effects

Put a directive immediately above a block. Press Space to show it.

```markdown
<!-- .element: class="fragment fade-in" -->

**One more point**
```

A plain `fragment` follows your transition settings. For one block, add `fade-in`, `fly-in`, `flow-in`, `typewriter`, `scatter`, `scatter-zoom`, or `no-animation`. The chosen speed and reduced motion preference still apply.

## License

Deckloom is free software under the [GNU General Public License, version 3 only](LICENSE) (GPL-3.0-only). You can use, modify and sell it. If you distribute a modified version, keep it under GPLv3 and provide recipients with the corresponding source under the terms of the license. You can keep private changes private.

Your own slides, notes and media remain yours. If you share an HTML presentation containing Deckloom, the license still applies to the included software.

The bundled [Marked parser](src/vendor/marked-LICENSE.md) retains its own license notices.


## Coming in v.0.24

The Library fits your presentations to the window. When no cover or opening image is available, Deckloom assigns a muted silhouette from 10 animals, 10 everyday objects and 10 plants. Reordering keeps the same placeholders.
