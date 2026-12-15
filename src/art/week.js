/* What the home page draws on each day, by New York time. Swap the names to change a day. */
import { LOTUS } from './lotus.js';
import { BONSAI } from './bonsai.js';
import { SUNSET, MOONRISE } from './sky.js';
import { KOIS } from './koi.js';
import { DRAGON } from './dragon.js';
import { GLOBE } from './globe.js';

export var WEEK = {monday:LOTUS, tuesday:BONSAI, wednesday:SUNSET, thursday:MOONRISE, friday:KOIS, saturday:DRAGON, sunday:GLOBE};
