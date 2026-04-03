begin
   for t in (
      select table_name
        from user_tables
       where table_name in ( 'FILTERS',
                             'FOLLOWS',
                             'GROUP_EVENTS',
                             'VIDEOS',
                             'PHOTOS_R1',
                             'PHOTOS_R2',
                             'SONGS_R1',
                             'SONGS_R2',
                             'REPORT_R1',
                             'REPORT_R2',
                             'POSTS',
                             'GROUPS_R1',
                             'GROUPS_R2',
                             'CATEGORY',
                             'PROFILES' )
   ) loop
      execute immediate 'DROP TABLE '
                        || t.table_name
                        || ' CASCADE CONSTRAINTS';
   end loop;
end;
/

/* ---------- BASE TABLES ---------- */
create table profiles (
   username     varchar(50),
   region       varchar(50) not null,
   pronouns     varchar(50),
   display_name varchar(80),
   primary key ( username )
);

create table category (
   name      varchar(100),
   icon      varchar(255) not null,
   colour    varchar(30) not null,
   age_range number(3) not null check ( age_range between 0 and 130 ),
   primary key ( name ),
   unique ( icon,
            colour )
);

/* ---------- GROUPS (DECOMPOSED) ---------- */
create table groups_r2 (
   member_count number(6) check ( member_count >= 0 ),
   popularity   varchar(30) not null check ( popularity in ( 'small',
                                                           'medium',
                                                           'popular',
                                                           'trending' ) ),
   primary key ( member_count )
);

create table groups_r1 (
   name             varchar(100),
   member_count     number(6) not null,
   privacy_setting  varchar(30) not null check ( privacy_setting in ( 'public',
                                                                     'private' ) ),
   creation_date    date not null,
   profile_username varchar(50) not null,
   category_name    varchar(100) not null,
   primary key ( name ),
   foreign key ( profile_username )
      references profiles ( username )
         on delete cascade,
   foreign key ( category_name )
      references category ( name ),
   foreign key ( member_count )
      references groups_r2 ( member_count )
         on delete cascade
);

/* ---------- POSTS ---------- */
create table posts (
   id               number(10) check ( id > 0 ),
   caption          varchar(1000),
   hashtag          varchar(255),
   location         varchar(255),
   profile_username varchar(50) not null,
   primary key ( id ),
   foreign key ( profile_username )
      references profiles ( username )
         on delete cascade
);

/* ---------- REPORTS (DECOMPOSED) ---------- */
create table report_r2 (
   incident_date date,
   status        varchar(30) not null check ( status in ( 'queued',
                                                   'pending',
                                                   'resolved' ) ),
   priority      varchar(30) not null check ( priority in ( 'low',
                                                       'urgent',
                                                       'top' ) ),
   primary key ( incident_date,
                 status )
);

create table report_r1 (
   report_id        number(10) check ( report_id > 0 ),
   status           varchar(30) not null check ( status in ( 'queued',
                                                   'pending',
                                                   'resolved' ) ),
   topic            varchar(255) not null,
   incident_date    date not null,
   profile_username varchar(50) not null,
   primary key ( report_id ),
   foreign key ( profile_username )
      references profiles ( username )
         on delete cascade,
      foreign key ( incident_date,
                    status )
         references report_r2 ( incident_date,
                                status )
            on delete cascade
);

/* ---------- SONGS (DECOMPOSED) ---------- */
create table songs_r2 (
   mood  varchar(30),
   genre varchar(50) not null,
   primary key ( mood )
);

create table songs_r1 (
   artist varchar(200),
   title  varchar(200),
   mood   varchar(30),
   bpm    number(3) not null check ( bpm > 0 ),
   primary key ( artist,
                 title ),
   foreign key ( mood )
      references songs_r2 ( mood )
         on delete set null
);

/* ---------- VIDEOS ---------- */
create table videos (
   post_id     number(10),
   fps         number(3) not null check ( fps > 0 ),
   quality     number(1) not null check ( quality between 1 and 3 ),
   length      number(4) not null check ( length > 0 ),
   song_artist varchar(200),
   song_title  varchar(200),
   primary key ( post_id ),
   foreign key ( post_id )
      references posts ( id )
         on delete cascade,
      foreign key ( song_artist,
                    song_title )
         references songs_r1 ( artist,
                               title )
            on delete set null
);

/* ---------- PHOTOS (DECOMPOSED) ---------- */
create table photos_r2 (
   format_type varchar(30),
   dimensions  varchar(30),
   file_size   number(10) not null check ( file_size > 0 ),
   primary key ( format_type,
                 dimensions )
);

create table photos_r1 (
   post_id     number(10),
   format_type varchar(30) not null,
   dimensions  varchar(30) not null,
   primary key ( post_id ),
   foreign key ( post_id )
      references posts ( id )
         on delete cascade,
      foreign key ( format_type,
                    dimensions )
         references photos_r2 ( format_type,
                                dimensions )
            on delete cascade
);

/* ---------- FILTERS ---------- */
create table filters (
   name          varchar(100),
   contrast      number(3) not null,
   temperature   number(3) not null,
   saturation    number(3) not null,
   photo_post_id number(10),
   primary key ( name ),
   unique ( contrast,
            temperature,
            saturation ),
   foreign key ( photo_post_id )
      references photos_r1 ( post_id )
         on delete cascade
);

/* ---------- GROUP EVENTS ---------- */
create table group_events (
   group_name     varchar(100) not null,
   event_title    varchar(200) not null,
   event_date     date not null,
   start_time     number(2) not null check ( start_time between 0 and 23 ),
   end_time       number(2) not null check ( end_time between 1 and 23 ),
   event_location varchar(255) not null,
   primary key ( group_name,
                 event_title ),
   unique ( event_date,
            start_time,
            end_time,
            event_location ),
   check ( end_time > start_time ),
   foreign key ( group_name )
      references groups_r1 ( name )
         on delete cascade
);

/* ---------- FOLLOWS ---------- */
create table follows (
   followed_username varchar(50) not null,
   follow_username   varchar(50) not null,
   primary key ( followed_username,
                 follow_username ),
   check ( followed_username <> follow_username ),
   foreign key ( followed_username )
      references profiles ( username )
         on delete cascade,
   foreign key ( follow_username )
      references profiles ( username )
         on delete cascade
);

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

insert into groups_r2 values ( 45,
                               'medium' );

insert into groups_r2 values ( 120,
                               'popular' );

insert into groups_r2 values ( 75,
                               'medium' );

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

insert into groups_r1 values ( 'science_hub',
                               45,
                               'public',
                               date '2021-01-10',
                               'Victor',
                               'Science' );

insert into groups_r1 values ( 'film_club',
                               120,
                               'private',
                               date '2018-08-21',
                               'Liza',
                               'Film' );

insert into groups_r1 values ( 'sports_daily',
                               75,
                               'public',
                               date '2019-06-15',
                               'Linda',
                               'Sports' );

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

insert into posts values ( 6,
                           'dance encore',
                           'throwback',
                           'Montreal',
                           'Liza' );

insert into posts values ( 7,
                           'festival night',
                           'music',
                           'Calgary',
                           'Victor' );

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

insert into videos values ( 6,
                            30,
                            2,
                            8,
                            'Beyonce',
                            'Single Ladies' );

insert into videos values ( 7,
                            24,
                            3,
                            9,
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

insert into filters values ( 'Golden Hour',
                             35,
                             65,
                             55,
                             4 );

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

insert into follows values ( 'Pilar',
                             'Linda' );

insert into follows values ( 'Liza',
                             'Victor' );

insert into follows values ( 'Emily',
                             'Victor' );

commit;