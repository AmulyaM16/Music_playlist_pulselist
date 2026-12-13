#ifndef PLAYLIST_H
#define PLAYLIST_H

#include <stdbool.h>

#define MAX_TITLE_LEN 120
#define MAX_ARTIST_LEN 120

typedef struct SongNode {
    int id;
    char title[MAX_TITLE_LEN];
    char artist[MAX_ARTIST_LEN];
    int duration_sec;
    struct SongNode *prev;
    struct SongNode *next;
} SongNode;

typedef struct Playlist {
    SongNode *head;
    SongNode *tail;
    SongNode *current;
    int count;
    int next_id;
} Playlist;

void init_playlist(Playlist *pl);
void free_playlist(Playlist *pl);
SongNode *add_song(Playlist *pl, const char *title, const char *artist, int duration_sec);
bool delete_song_by_id(Playlist *pl, int id);
bool delete_song_by_title(Playlist *pl, const char *title);
void search_songs(const Playlist *pl, const char *query);
void display_playlist(const Playlist *pl);
void play_current(const Playlist *pl);
void play_next(Playlist *pl);
void play_prev(Playlist *pl);
void reshuffle_playlist(Playlist *pl);
void format_duration(int total_sec, char *buffer, int buf_size);

#endif
