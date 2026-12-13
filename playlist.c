#include "playlist.h"
#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static void to_lower_str(const char *src, char *dst, size_t dst_size) {
    size_t i = 0;
    for (; i + 1 < dst_size && src[i] != '\0'; i++) {
        dst[i] = (char)tolower((unsigned char)src[i]);
    }
    dst[i] = '\0';
}

void format_duration(int total_sec, char *buffer, int buf_size) {
    if (total_sec < 0) total_sec = 0;
    int mins = total_sec / 60;
    int secs = total_sec % 60;
    snprintf(buffer, (size_t)buf_size, "%02d:%02d", mins, secs);
}

void init_playlist(Playlist *pl) {
    pl->head = NULL;
    pl->tail = NULL;
    pl->current = NULL;
    pl->count = 0;
    pl->next_id = 1;
}

void free_playlist(Playlist *pl) {
    SongNode *curr = pl->head;
    while (curr != NULL) {
        SongNode *nxt = curr->next;
        free(curr);
        curr = nxt;
    }
    pl->head = NULL;
    pl->tail = NULL;
    pl->current = NULL;
    pl->count = 0;
}

SongNode *add_song(Playlist *pl, const char *title, const char *artist, int duration_sec) {
    SongNode *node = (SongNode *)malloc(sizeof(SongNode));
    if (!node) {
        fprintf(stderr, "Memory allocation failed.\n");
        return NULL;
    }

    node->id = pl->next_id++;
    strncpy(node->title, title, MAX_TITLE_LEN - 1);
    node->title[MAX_TITLE_LEN - 1] = '\0';
    strncpy(node->artist, artist, MAX_ARTIST_LEN - 1);
    node->artist[MAX_ARTIST_LEN - 1] = '\0';
    node->duration_sec = duration_sec > 0 ? duration_sec : 0;
    node->prev = NULL;
    node->next = NULL;

    if (pl->head == NULL) {
        pl->head = node;
        pl->tail = node;
        pl->current = node;
    } else {
        node->prev = pl->tail;
        pl->tail->next = node;
        pl->tail = node;
    }

    pl->count++;
    return node;
}

static void unlink_and_free(Playlist *pl, SongNode *node) {
    if (pl->current == node) {
        if (node->next != NULL) {
            pl->current = node->next;
        } else if (node->prev != NULL) {
            pl->current = node->prev;
        } else {
            pl->current = NULL;
        }
    }

    if (node->prev != NULL) {
        node->prev->next = node->next;
    } else {
        pl->head = node->next;
    }

    if (node->next != NULL) {
        node->next->prev = node->prev;
    } else {
        pl->tail = node->prev;
    }

    free(node);
    pl->count--;
}

bool delete_song_by_id(Playlist *pl, int id) {
    SongNode *curr = pl->head;
    while (curr != NULL) {
        if (curr->id == id) {
            unlink_and_free(pl, curr);
            return true;
        }
        curr = curr->next;
    }
    return false;
}

bool delete_song_by_title(Playlist *pl, const char *title) {
    char target_low[MAX_TITLE_LEN];
    char curr_low[MAX_TITLE_LEN];
    to_lower_str(title, target_low, sizeof(target_low));

    SongNode *curr = pl->head;
    while (curr != NULL) {
        to_lower_str(curr->title, curr_low, sizeof(curr_low));
        if (strcmp(curr_low, target_low) == 0) {
            unlink_and_free(pl, curr);
            return true;
        }
        curr = curr->next;
    }
    return false;
}

void search_songs(const Playlist *pl, const char *query) {
    char q_low[MAX_TITLE_LEN];
    char t_low[MAX_TITLE_LEN];
    char a_low[MAX_ARTIST_LEN];
    to_lower_str(query, q_low, sizeof(q_low));

    int matches = 0;
    const SongNode *curr = pl->head;
    printf("\n--- Search Results for \"%s\" ---\n", query);
    while (curr != NULL) {
        to_lower_str(curr->title, t_low, sizeof(t_low));
        to_lower_str(curr->artist, a_low, sizeof(a_low));
        if (strstr(t_low, q_low) != NULL || strstr(a_low, q_low) != NULL) {
            char dur[16];
            format_duration(curr->duration_sec, dur, sizeof(dur));
            printf("  [#%d] %s - %s (%s)\n", curr->id, curr->title, curr->artist, dur);
            matches++;
        }
        curr = curr->next;
    }
    if (matches == 0) {
        printf("  No matching songs found.\n");
    }
}

void display_playlist(const Playlist *pl) {
    printf("\n========================================================\n");
    printf("  PLAYLIST (%d song%s)\n", pl->count, pl->count == 1 ? "" : "s");
    printf("========================================================\n");
    if (pl->head == NULL) {
        printf("  (Playlist is empty)\n");
        return;
    }

    int index = 1;
    int total_sec = 0;
    const SongNode *curr = pl->head;
    while (curr != NULL) {
        char dur[16];
        format_duration(curr->duration_sec, dur, sizeof(dur));
        const char *marker = (curr == pl->current) ? "->" : "  ";
        printf("%s %2d. [#%d] %-26s | %-18s | %s\n",
               marker, index++, curr->id, curr->title, curr->artist, dur);
        total_sec += curr->duration_sec;
        curr = curr->next;
    }

    char total_buf[16];
    format_duration(total_sec, total_buf, sizeof(total_buf));
    printf("--------------------------------------------------------\n");
    printf("  Total Duration: %s\n", total_buf);
}

void play_current(const Playlist *pl) {
    if (pl->current == NULL) {
        printf("\n[Player] Playlist is empty.\n");
        return;
    }
    char dur[16];
    format_duration(pl->current->duration_sec, dur, sizeof(dur));
    printf("\n[Now Playing] [#%d] \"%s\" by %s (%s)\n",
           pl->current->id, pl->current->title, pl->current->artist, dur);
}

void play_next(Playlist *pl) {
    if (pl->current == NULL) {
        printf("\n[Player] Playlist is empty.\n");
        return;
    }
    if (pl->current->next != NULL) {
        pl->current = pl->current->next;
        play_current(pl);
    } else {
        printf("\n[Player] Reached the end of the playlist.\n");
    }
}

void play_prev(Playlist *pl) {
    if (pl->current == NULL) {
        printf("\n[Player] Playlist is empty.\n");
        return;
    }
    if (pl->current->prev != NULL) {
        pl->current = pl->current->prev;
        play_current(pl);
    } else {
        printf("\n[Player] Already at the first song.\n");
    }
}

void reshuffle_playlist(Playlist *pl) {
    if (pl->count < 2) {
        printf("\n[Shuffle] Need at least 2 songs to reshuffle.\n");
        return;
    }

    SongNode **arr = (SongNode **)malloc((size_t)pl->count * sizeof(SongNode *));
    if (!arr) {
        fprintf(stderr, "Memory allocation failed during shuffle.\n");
        return;
    }

    SongNode *curr = pl->head;
    for (int i = 0; i < pl->count; i++) {
        arr[i] = curr;
        curr = curr->next;
    }

    for (int i = pl->count - 1; i > 0; i--) {
        int j = rand() % (i + 1);
        SongNode *tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
    }

    for (int i = 0; i < pl->count; i++) {
        arr[i]->prev = (i > 0) ? arr[i - 1] : NULL;
        arr[i]->next = (i + 1 < pl->count) ? arr[i + 1] : NULL;
    }

    pl->head = arr[0];
    pl->tail = arr[pl->count - 1];
    free(arr);
    printf("\n[Shuffle] Playlist reshuffled and doubly linked pointers updated.\n");
}
