/* ---------- BASE TABLES ---------- */
insert into profiles values ( 'Linda',
                              'Canada',
                              'she/her',
                              'unreality' );

insert into profiles values ( 'Liza',
                              'Canada',
                              'she/her',
                              'lizaj' );

insert into profiles values ( 'Victor',
                              'Canada',
                              'he/him',
                              'paradise' );

insert into profiles values ( 'Emily',
                              'Italy',
                              'they/them',
                              'Em' );

insert into profiles values ( 'Pilar',
                              'Argentina',
                              'she/they',
                              'Yay' );

insert into category values ( 'Sports',
                              'Basketball',
                              'Red',
                              12 );

insert into category values ( 'Arts and Crafts',
                              'Paintbrush',
                              'Pink',
                              12 );

insert into category values ( 'Film',
                              'Camera',
                              'Gray',
                              21 );

insert into category values ( 'Plants',
                              'Flower',
                              'Green',
                              10 );

insert into category values ( 'Science',
                              'Microscope',
                              'Blue',
                              10 );

/* ---------- GROUPS (DECOMPOSED) ---------- */
insert into groups_r2 values ( 30,
                               'trending' );

insert into groups_r2 values ( 5,
                               'small' );

insert into groups_r2 values ( 90,
                               'popular' );

insert into groups_r2 values ( 10,
                               'medium' );

insert into groups_r2 values ( 600,
                               'popular' );

insert into groups_r1 values ( 'group',
                               30,
                               'private',
                               date '2020-12-05',
                               'Linda',
                               'Science' );

insert into groups_r1 values ( 'party',
                               5,
                               'public',
                               date '2005-12-05',
                               'Victor',
                               'Film' );

insert into groups_r1 values ( 'sporty',
                               90,
                               'private',
                               date '2015-11-16',
                               'Liza',
                               'Arts and Crafts' );

insert into groups_r1 values ( 'fun',
                               10,
                               'public',
                               date '2004-04-04',
                               'Pilar',
                               'Sports' );

insert into groups_r1 values ( 'photographers',
                               600,
                               'private',
                               date '2012-12-12',
                               'Emily',
                               'Plants' );

/* ---------- POSTS ---------- */
insert into posts values ( 1,
                           'yes',
                           'dance',
                           'Vancouver',
                           'Linda' );

insert into posts values ( 2,
                           'happy',
                           'vacation',
                           'Chicago',
                           'Pilar' );

insert into posts values ( 3,
                           'yay',
                           'travel',
                           'Ottawa',
                           'Victor' );

insert into posts values ( 4,
                           'happy',
                           'vacation',
                           'London',
                           'Liza' );

insert into posts values ( 5,
                           'happy',
                           'vacation',
                           'Toronto',
                           'Emily' );

/* ---------- REPORTS (DECOMPOSED) ---------- */
insert into report_r2 values ( date '2011-11-11',
                               'pending',
                               'urgent' );

insert into report_r2 values ( date '2012-12-12',
                               'resolved',
                               'low' );

insert into report_r2 values ( date '2001-01-01',
                               'queued',
                               'top' );

insert into report_r2 values ( date '2002-02-02',
                               'pending',
                               'low' );

insert into report_r2 values ( date '2003-03-03',
                               'resolved',
                               'top' );

insert into report_r1 values ( 1,
                               'pending',
                               'Technical Issue',
                               date '2011-11-11',
                               'Emily' );

insert into report_r1 values ( 2,
                               'resolved',
                               'Inappropriate Content',
                               date '2012-12-12',
                               'Liza' );

insert into report_r1 values ( 3,
                               'queued',
                               'Question',
                               date '2001-01-01',
                               'Linda' );

insert into report_r1 values ( 4,
                               'pending',
                               'Question',
                               date '2002-02-02',
                               'Victor' );

insert into report_r1 values ( 5,
                               'resolved',
                               'Question',
                               date '2003-03-03',
                               'Pilar' );

/* ---------- SONGS (DECOMPOSED) ---------- */
insert into songs_r2 values ( 'happy',
                              'pop' );

insert into songs_r2 values ( 'intense',
                              'rock' );

insert into songs_r2 values ( 'introspective',
                              'rap' );

insert into songs_r2 values ( 'calm',
                              'jazz' );

insert into songs_r2 values ( 'energetic',
                              'EDM' );

insert into songs_r1 values ( 'Beyonce',
                              'Single Ladies',
                              'happy',
                              97 );

insert into songs_r1 values ( 'Kendrick Lamar',
                              'u',
                              'introspective',
                              72 );

insert into songs_r1 values ( 'Linkin Park',
                              'In the End',
                              'intense',
                              105 );

insert into songs_r1 values ( 'John Coltrane',
                              'So What',
                              'calm',
                              136 );

insert into songs_r1 values ( 'Avicii',
                              'Levels',
                              'energetic',
                              126 );

/* ---------- VIDEOS ---------- */
insert into videos values ( 1,
                            24,
                            1,
                            3,
                            'Beyonce',
                            'Single Ladies' );

insert into videos values ( 2,
                            21,
                            2,
                            4,
                            'Kendrick Lamar',
                            'u' );

insert into videos values ( 3,
                            20,
                            2,
                            5,
                            'Linkin Park',
                            'In the End' );

insert into videos values ( 4,
                            21,
                            3,
                            6,
                            'John Coltrane',
                            'So What' );

insert into videos values ( 5,
                            21,
                            2,
                            7,
                            'Avicii',
                            'Levels' );

/* ---------- PHOTOS (DECOMPOSED) ---------- */
insert into photos_r2 values ( 'jpeg',
                               'small',
                               60 );

insert into photos_r2 values ( 'png',
                               'small',
                               130 );

insert into photos_r2 values ( 'jpeg',
                               'big',
                               70 );

insert into photos_r2 values ( 'png',
                               'big',
                               150 );

insert into photos_r2 values ( 'jpeg',
                               'large',
                               80 );

insert into photos_r1 values ( 1,
                               'jpeg',
                               'small' );

insert into photos_r1 values ( 2,
                               'png',
                               'small' );

insert into photos_r1 values ( 3,
                               'jpeg',
                               'big' );

insert into photos_r1 values ( 4,
                               'png',
                               'big' );

insert into photos_r1 values ( 5,
                               'jpeg',
                               'large' );

/* ---------- FILTERS ---------- */
insert into filters values ( 'Vintage Glow',
                             15,
                             20,
                             25,
                             1 );

insert into filters values ( 'Sunset Pop',
                             45,
                             60,
                             70,
                             1 );

insert into filters values ( 'Cool Fade',
                             25,
                             35,
                             40,
                             2 );

insert into filters values ( 'Forest Boost',
                             55,
                             20,
                             65,
                             3 );

insert into filters values ( 'Night Film',
                             70,
                             10,
                             30,
                             3 );

insert into filters values ( 'Soft Bloom',
                             20,
                             50,
                             45,
                             4 );

insert into filters values ( 'City Contrast',
                             80,
                             15,
                             35,
                             5 );

/* ---------- GROUP EVENTS ---------- */
insert into group_events values ( 'group',
                                  'discussion',
                                  date '2005-02-02',
                                  12,
                                  13,
                                  'Classroom' );

insert into group_events values ( 'party',
                                  'celebration',
                                  date '2011-11-11',
                                  13,
                                  15,
                                  'Concert Hall' );

insert into group_events values ( 'sporty',
                                  'bball game',
                                  date '2025-10-09',
                                  12,
                                  14,
                                  'Rec Center' );

insert into group_events values ( 'fun',
                                  'picnic',
                                  date '2004-04-04',
                                  15,
                                  17,
                                  'Field' );

insert into group_events values ( 'photographers',
                                  'screening',
                                  date '2026-05-05',
                                  7,
                                  10,
                                  'Theatre' );

/* ---------- FOLLOWS ---------- */
insert into follows values ( 'Liza',
                             'Pilar' );

insert into follows values ( 'Pilar',
                             'Victor' );

insert into follows values ( 'Linda',
                             'Victor' );

insert into follows values ( 'Emily',
                             'Liza' );

insert into follows values ( 'Linda',
                             'Emily' );

insert into follows values ( 'Victor',
                             'Liza' );

insert into follows values ( 'Linda',
                             'Liza' );

insert into follows values ( 'Pilar',
                             'Liza' );

commit;