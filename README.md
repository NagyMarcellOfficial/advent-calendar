Advent calendar game

Brief summary of the game

This game is an advent themed web application. The player is going to receive an artist name and a title everyday during the advent outside of this game. Then they open the game and they are going to see the covers of christmas songs on the advent calendar.
They can play the songs and they have to figure out which cover and song belongs to the artis and title they received that day. If they found the song of the first day they need to move it to the first place in the calendar as the songs are going to be shuffled.
The second they have to find the song for the second place and so on until they reach the end of the calender after 25 days. After every week there's going to be a check which shows how many songs were put in the right slot. The goal of the game is to match the correct order of songs on the last day.

UI of the game

The whole screen is goig to have a background which should be background4.jpg filling the whole screen. On the center of the screen the calender should be displayed which is going to be the calendar2.jpg. Behind this calendar background should be a white background which is slightly bigger than the calendar so it can be distinguished from the whole screen background.
On the calendar background the 5x5 grid should be displayed. The grid should consists of equal sized square cells. A cell should be white and in the center with a minimal padding from the edges it should display a cover image of a song. The config.json in this folder determines the cells with id, image and song.
In every cell there should be a small number between 1-25 in the bottom left corner. The 1 should be in the bottom left cell of the grid then 2 should be in the next cell on the right of 1. 5 will be in the bottom right cell. Above the 1 it should has 6, above 2 it should has 6 and so on. The top right will have 25. Fill the cells so the number one cell should contain the song and image with id one, the cell number two should have the 
the song and image with id two and so on.
On the center of the image a play button should be displayed in default case. Above the calendar with some padding there should be a text centered saying "Luca's calendar". Under the calendar with some padding there should be a text saying "You can check the first seven songs". An under this with some padding a button which says "Reveal". Both this text and button should be hidden by default.

Gameplay

The player should be able to click on the play button and after that the song tied to that cell should start to play from the beginning and the play button should change to a pause button. If the pause button is clicked the music should stop. On music at a time can be played. If one is playing and an other is clicked then the previous one should stop before the new starts.
The image and button in a cell should be tied together and be draggable. If the player drags a cell over an other and stops pressing the mouse down then the two cells should change content. By content I mean the image and the button. The app should persist the state of the grid. When the app first loads it should read the config.json file and load the images to the correct cells. The subfolders of the images and songs are defined in config.json. Every song is paused by default. The songs and images are tied together in the config.json and has an id. To win the game the player has to rearrange the cells to the correct order (also defined in config.json as correctOrder).
On the 6th, 13th, 20th and 22th of december the Reveal button should be visible and clickable, also the text above it. Clicking on this button should trigger a logic which checks the order of the images. On the 6th the first 8 cell should be checked, on the 13th the first 15, on the 20th the first 22 and on the 22th all the cells should be checked. The result of the check is that the cells which contains the correct image and song should be highlighted with green and the incorrect ones should be red. This green and red highlight should be a bit transparent so the image should be a bit visible under them. After a check when the user swaps 2 cells the highlight of those should disappear.
The check button can be clicked 3 times and there should be a counter below the button which shows how many checks left. The number of checks left shoud be persisted.

Dev settings

If you click quickly 5 times in a row anywhere on the background the a dev settings window should be opened. This should be a small window in the top right corner and it should has an x button to close it, a toggle for mocking all the speacial dates like 6th, 13th, 20th and 22th of december, a Test reveal button which trigger the check of the order but the number of cheks are not limited, and a button which reset the game to the state which is defined in the config.json file.

Environment

I use visual studio code 1.148.0 for the development and I want to publish this game as a github page.