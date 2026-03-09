begin
   for t in (
      select table_name
        from user_tables
       where table_name in ( 'FOLLOWS',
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
   age_range number not null,
   primary key ( name ),
   unique ( icon,
            colour )
);

/* ---------- GROUPS (DECOMPOSED) ---------- */
create table groups_r2 (
   member_count number,
   popularity   varchar(30),
   primary key ( member_count )
);

create table groups_r1 (
   name             varchar(100),
   member_count     number,
   privacy_setting  varchar(30),
   creation_date    number,
   profile_username varchar(50),
   category_name    varchar(100),
   primary key ( name ),
   foreign key ( profile_username )
      references profiles ( username ),
   foreign key ( category_name )
      references category ( name ),
   foreign key ( member_count )
      references groups_r2 ( member_count )
);

/* ---------- POSTS ---------- */
create table posts (
   id               number,
   caption          varchar(1000),
   hashtag          varchar(255),
   location         varchar(255),
   profile_username varchar(50) not null,
   primary key ( id ),
   foreign key ( profile_username )
      references profiles ( username )
);

/* ---------- REPORTS (DECOMPOSED) ---------- */
create table report_r2 (
   incident_date number,
   status        varchar(30),
   priority      varchar(30),
   primary key ( incident_date,
                 status )
);

create table report_r1 (
   report_id        number,
   status           varchar(30),
   topic            varchar(255),
   incident_date    number,
   profile_username varchar(50),
   primary key ( report_id ),
   foreign key ( profile_username )
      references profiles ( username ),
      foreign key ( incident_date,
                    status )
         references report_r2 ( incident_date,
                                status )
);

/* ---------- SONGS (DECOMPOSED) ---------- */
create table songs_r2 (
   mood  varchar(30),
   genre varchar(50),
   primary key ( mood )
);

create table songs_r1 (
   artist varchar(200),
   title  varchar(200),
   mood   varchar(30),
   bpm    number,
   primary key ( artist,
                 title ),
   foreign key ( mood )
      references songs_r2 ( mood )
);

/* ---------- VIDEOS ---------- */
create table videos (
   post_id     number,
   fps         number not null,
   quality     number not null,
   length      number not null,
   song_artist varchar(200),
   song_title  varchar(200),
   primary key ( post_id ),
   foreign key ( post_id )
      references posts ( id ),
      foreign key ( song_artist,
                    song_title )
         references songs_r1 ( artist,
                               title )
);

/* ---------- PHOTOS (DECOMPOSED) ---------- */
create table photos_r2 (
   format_type varchar(30),
   dimensions  varchar(30),
   file_size   number,
   primary key ( format_type,
                 dimensions )
);

create table photos_r1 (
   post_id     number,
   format_type varchar(30),
   dimensions  varchar(30),
   primary key ( post_id ),
   foreign key ( post_id )
      references posts ( id ),
      foreign key ( format_type,
                    dimensions )
         references photos_r2 ( format_type,
                                dimensions )
);

/* ---------- GROUP EVENTS ---------- */
create table group_events (
   group_name     varchar(100) not null,
   event_title    varchar(200) not null,
   event_date     number not null,
   start_time     number not null,
   end_time       number not null,
   event_location varchar(255) not null,
   primary key ( group_name,
                 event_title ),
   unique ( event_date,
            start_time,
            end_time,
            event_location ),
   foreign key ( group_name )
      references groups_r1 ( name )
);

/* ---------- FOLLOWS ---------- */
create table follows (
   followed_username varchar(50) not null,
   follow_username   varchar(50) not null,
   primary key ( followed_username,
                 follow_username ),
   foreign key ( followed_username )
      references profiles ( username ),
   foreign key ( follow_username )
      references profiles ( username )
);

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
                              'Green',
                              10 );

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
                               120520,
                               'Linda',
                               'Science' );

insert into groups_r1 values ( 'party',
                               5,
                               'public',
                               120505,
                               'Victor',
                               'Film' );

insert into groups_r1 values ( 'sporty',
                               90,
                               'private',
                               111615,
                               'Liza',
                               'Arts and Crafts' );

insert into groups_r1 values ( 'fun',
                               10,
                               'public',
                               040404,
                               'Pilar',
                               'Sports' );

insert into groups_r1 values ( 'photographers',
                               600,
                               'private',
                               121212,
                               'Emily',
                               'Plants' );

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

insert into report_r2 values ( 111111,
                               'pending',
                               'urgent' );

insert into report_r2 values ( 121212,
                               'resolved',
                               'low' );

insert into report_r2 values ( 010101,
                               'queued',
                               'top' );

insert into report_r2 values ( 020202,
                               'pending',
                               'low' );

insert into report_r2 values ( 030303,
                               'resolved',
                               'top' );

insert into report_r1 values ( 1,
                               'pending',
                               'Technical Issue',
                               111111,
                               'Emily' );

insert into report_r1 values ( 2,
                               'resolved',
                               'Inappropiate Content',
                               121212,
                               'Liza' );

insert into report_r1 values ( 3,
                               'queued',
                               'Question',
                               010101,
                               'Linda' );

insert into report_r1 values ( 4,
                               'pending',
                               'Question',
                               020202,
                               'Victor' );

insert into report_r1 values ( 5,
                               'resolved',
                               'Question',
                               030303,
                               'Pilar' );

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

insert into songs_r1 values ( 'Levels',
                              'Avicii',
                              'energetic',
                              126 );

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
                            'Levels',
                            'Avicii' );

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
                               'big' );

insert into group_events values ( 'group',
                                  'discussion',
                                  020205,
                                  12,
                                  13,
                                  'Classroom' );

insert into group_events values ( 'party',
                                  'celebration',
                                  111111,
                                  13,
                                  15,
                                  'Concert Hall' );

insert into group_events values ( 'sporty',
                                  'bball game',
                                  100925,
                                  12,
                                  14,
                                  'Rec Center' );

insert into group_events values ( 'fun',
                                  'picnic',
                                  040404,
                                  15,
                                  17,
                                  'Field' );

insert into group_events values ( 'photographers',
                                  'screening',
                                  050526,
                                  7,
                                  10,
                                  'Theatre' );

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

commit;