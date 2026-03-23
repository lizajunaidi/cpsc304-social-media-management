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