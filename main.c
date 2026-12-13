#include "playlist.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static void read_line(char *buf, size_t size) {
    if (fgets(buf, (int)size, stdin) != NULL) {
        size_t len = strlen(buf);
        if (len > 0 && buf[len - 1] == '\n') {
            buf[len - 1] = '\0';
        }
    }
}

int main(void) {
    srand((unsigned int)time(NULL));

    Playlist pl;
    init_playlist(&pl);

    /* Sample initial tracks */
    add_song(&pl, "Blinding Lights", "The Weeknd", 200);
    add_song(&pl, "Levitating", "Dua Lipa", 203);
    add_song(&pl, "Shape of You", "Ed Sheeran", 233);
    add_song(&pl, "Believer", "Imagine Dragons", 204);

    int choice = -1;
    while (choice != 0) {
        printf("\n=== Music Playlist Manager (Doubly Linked List) ===\n");
        printf("1. Display Playlist\n");
        printf("2. Add Song\n");
        printf("3. Search Song (Title or Artist)\n");
        printf("4. Delete Song by ID\n");
        printf("5. Delete Song by Title\n");
        printf("6. Play Current Song\n");
        printf("7. Next Song (current->next)\n");
        printf("8. Previous Song (current->prev)\n");
        printf("9. Reshuffle Playlist\n");
        printf("0. Exit\n");
        printf("Enter choice: ");

        if (scanf("%d", &choice) != 1) {
            int c;
            while ((c = getchar()) != '\n' && c != EOF) {}
            printf("Invalid input. Please enter a number.\n");
            continue;
        }
        int c;
        while ((c = getchar()) != '\n' && c != EOF) {}

        if (choice == 1) {
            display_playlist(&pl);
        } else if (choice == 2) {
            char title[MAX_TITLE_LEN];
            char artist[MAX_ARTIST_LEN];
            int mins = 0, secs = 0;

            printf("Song Title: ");
            read_line(title, sizeof(title));
            printf("Artist Name: ");
            read_line(artist, sizeof(artist));
            printf("Duration (minutes seconds, e.g. 3 45): ");
            if (scanf("%d %d", &mins, &secs) != 2) {
                while ((c = getchar()) != '\n' && c != EOF) {}
                printf("Invalid duration.\n");
                continue;
            }
            while ((c = getchar()) != '\n' && c != EOF) {}

            SongNode *added = add_song(&pl, title, artist, mins * 60 + secs);
            if (added) {
                printf("Added [#%d] \"%s\" by %s.\n", added->id, added->title, added->artist);
            }
        } else if (choice == 3) {
            char query[MAX_TITLE_LEN];
            printf("Enter song title or artist to search: ");
            read_line(query, sizeof(query));
            search_songs(&pl, query);
        } else if (choice == 4) {
            int id = 0;
            printf("Enter Song ID to delete: ");
            if (scanf("%d", &id) == 1) {
                while ((c = getchar()) != '\n' && c != EOF) {}
                if (delete_song_by_id(&pl, id)) {
                    printf("Deleted song #%d.\n", id);
                } else {
                    printf("Song #%d not found.\n", id);
                }
            } else {
                while ((c = getchar()) != '\n' && c != EOF) {}
            }
        } else if (choice == 5) {
            char title[MAX_TITLE_LEN];
            printf("Enter exact Song Title to delete: ");
            read_line(title, sizeof(title));
            if (delete_song_by_title(&pl, title)) {
                printf("Deleted \"%s\".\n", title);
            } else {
                printf("Song \"%s\" not found.\n", title);
            }
        } else if (choice == 6) {
            play_current(&pl);
        } else if (choice == 7) {
            play_next(&pl);
        } else if (choice == 8) {
            play_prev(&pl);
        } else if (choice == 9) {
            reshuffle_playlist(&pl);
            display_playlist(&pl);
        } else if (choice == 0) {
            printf("Exiting and freeing playlist memory...\n");
        } else {
            printf("Unknown option.\n");
        }
    }

    free_playlist(&pl);
    return 0;
}
