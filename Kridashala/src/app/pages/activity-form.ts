import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { Icon } from '../shared/icon';
import { ChildPicker, Modal } from '../shared/ui';
import { DataService, apiTime } from '../core/data.service';
import { ToastService } from '../core/toast.service';
import { readFiles } from '../core/csv';

export type ActivityType = 'diary' | 'photos' | 'videos' | 'play' | 'observation' | 'star' | 'food' | 'sleep' | 'potty' | 'health';

const TITLES: Record<ActivityType, string> = {
  diary: 'Diary', photos: 'Photos', videos: 'Videos', play: 'Play and Learn', observation: 'Observation', star: 'Star', food: 'Food', sleep: 'Sleep', potty: 'Potty', health: 'Health',
};
const API_TYPES: Record<ActivityType, string> = {
  diary: 'diary', photos: 'photos', videos: 'videos', play: 'playAndLearn', observation: 'observation', star: 'star', food: 'food', sleep: 'sleep', potty: 'potty', health: 'health',
};

@Component({
  selector: 'app-activity-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, ChildPicker, FormsModule, Modal, NgTemplateOutlet],
  styleUrl: './activity-form.scss',
  templateUrl: './activity-form.html',
})
export class ActivityForm {
  private readonly data = inject(DataService);
  private readonly toast = inject(ToastService);
  readonly type = input.required<ActivityType>();

  protected readonly children = signal<string[]>([]);
  protected readonly choice = signal<string[]>([]);
  protected readonly sub = signal<string>('');
  protected readonly files = signal<string[]>([]);
  protected readonly fileNames = signal<string[]>([]);
  private readonly rawFiles = signal<File[]>([]);
  protected readonly submitting = signal(false);
  protected readonly meals = signal<Record<string, string>>({});
  protected readonly tplOpen = signal(false);
  protected readonly addTplOpen = signal(false);
  protected details = '';
  protected search = '';
  protected from = '';
  protected to = '';
  protected time = new Date().toTimeString().slice(0, 5);
  protected notifyStaff = false;
  protected likes = 'like';
  protected comments = 'comment';
  protected staffNotify = 'program';
  protected font = 'Poppins';
  protected size = '14px';
  protected bold = false;
  protected italic = false;
  protected foodSource = 'School Food';
  protected growth = { height: '', weight: '' };
  protected tplName = '';
  protected dragging = false;

  readonly templates = this.data.diaryTemplates;

  protected readonly opts = {
    diary: ['Announcement', 'Birthday Wishes', 'Holiday', 'Homework', 'Lesson Plan', 'Reminder'],
    playType: ['Indoor', 'Outdoor'],
    play: ['Art', 'Craft', 'Painting', 'Music', 'Dance', 'Building blocks', 'Pottery', 'Colours', 'Shapes', 'Rhymes', 'Days'],
    observation: ['Language', 'Learning', 'Behaviour', 'Attendance', 'Fine Motor Skills', 'Gross Motor Skills', 'Numbers', 'Social', 'Emotional', 'Cognitive'],
    star: ['Friendly', 'Brave', 'Quick Learner', 'Helping', 'Punctual', 'Creative'],
    meal: ['Breakfast', 'Morning Snack', 'Lunch', 'Evening Snack', 'Dinner', 'Liquids'],
    mealItems: ['Biscuits', 'Bread', 'Curd', 'Daal', 'Dosa', 'Fruits', 'Idly', 'Juice', 'Milk', 'Rice', 'Roti', 'Water'],
    qty: ['All', 'Most', 'Some', 'None'],
    potty: { Diaper: ['Wet', 'Soiled', 'Dry'], Potty: ['Pee', 'Poo'] } as Record<string, string[]>,
    health: ['Sick', 'Medicine', 'Growth', 'Incident'],
  };
  protected readonly starEmoji: Record<string, string> = { Friendly: '🤝', Brave: '🦁', 'Quick Learner': '🚀', Helping: '🙌', Punctual: '⏰', Creative: '🎨' };

  protected readonly title = computed(() => TITLES[this.type()]);
  protected readonly isMedia = computed(() => this.type() === 'photos' || this.type() === 'videos');

  // Presentational helpers for the step composer summary (read-only).
  protected readonly childNames = computed(() => this.children().map((id) => this.data.childName(id) ?? '?'));
  protected readonly choiceLabel = computed(() => ({
    diary: 'Type of Communication', play: 'Activity Name', observation: 'Observation Type', star: 'Star Type', food: 'Select meal type',
    potty: 'Activity Type', health: 'Select Health Update Type', photos: '', videos: '', sleep: '',
  } as Record<ActivityType, string>)[this.type()]);
  protected readonly optLabels: Record<string, string> = {
    like: 'Allow parents to like', likeView: 'Allow parents to like & view all likes',
    comment: 'Allow parents to comment', commentView: 'Allow parents to comment & view all comments',
    me: 'Only me', program: 'Staff in the program', admin: 'Staff in the program + Admin',
  };
  hasDetails() { return !!this.details.trim(); }
  timeRange() { return this.from || this.to ? `${this.from || '--:--'} – ${this.to || '--:--'}` : ''; }

  wordCount() { return this.details.trim() ? this.details.trim().split(/\s+/).length : 0; }

  pickOne(v: string) { this.choice.set(this.choice()[0] === v ? [] : [v]); }
  pickMany(v: string) { this.choice.update((c) => (c.includes(v) ? c.filter((x) => x !== v) : [...c, v])); }
  toggleMeal(item: string) {
    this.meals.update((m) => { const n = { ...m }; if (n[item]) delete n[item]; else n[item] = 'All'; return n; });
  }
  setQty(item: string, q: string) { this.meals.update((m) => ({ ...m, [item]: q })); }
  mealKeys() { return Object.keys(this.meals()); }
  filtered(list: string[]) { const q = this.search.toLowerCase(); return list.filter((x) => x.toLowerCase().includes(q)); }

  async onFiles(list: FileList | null) {
    if (!list?.length) return;
    const accept = this.type() === 'videos' ? /video\/mp4/ : this.type() === 'photos' ? /image\/(jpe?g|png)/ : /.*/;
    const ok = Array.from(list).filter((f) => accept.test(f.type));
    if (ok.length < list.length) this.toast.error('Some files were skipped (unsupported format)');
    const isImg = (f: File) => f.type.startsWith('image/');
    const urls = await readFiles(ok, 10);
    this.files.update((f) => [...f, ...urls.map((u, i) => (isImg(ok[i]) ? u : ''))]);
    this.fileNames.update((n) => [...n, ...ok.slice(0, 10).map((f) => f.name)]);
    this.rawFiles.update((r) => [...r, ...ok.slice(0, 10)]);
  }
  removeFile(i: number) {
    this.files.update((f) => f.filter((_, j) => j !== i));
    this.fileNames.update((f) => f.filter((_, j) => j !== i));
    this.rawFiles.update((f) => f.filter((_, j) => j !== i));
  }
  drop(e: DragEvent) { e.preventDefault(); this.dragging = false; this.onFiles(e.dataTransfer?.files ?? null); }

  writeWithAi() {
    const kind = this.choice()[0] ?? 'Announcement';
    const samples: Record<string, string> = {
      Announcement: 'Dear Parents,\n\nWe are excited to share that our class will be celebrating "Colours Week" starting Monday. Please dress your child in the colour of the day and send a small object of that colour for show-and-tell.\n\nThank you for your continued support!',
      'Birthday Wishes': 'Happy Birthday, little star! 🎉 Wishing you a day full of smiles, cake and fun with your friends. Have a wonderful year ahead!',
      Holiday: 'Dear Parents,\n\nPlease note that school will remain closed tomorrow on account of the public holiday. Classes will resume as usual the following day.',
      Homework: "Today's homework:\n• Practise writing the letters A–E\n• Colour the apple worksheet\n• Revise the rhyme we learnt in class",
      'Lesson Plan': "This week's theme is \"My Family\". Children will learn family-member names, draw a family portrait and share stories during circle time.",
      Reminder: 'Gentle reminder: please send a labelled water bottle and an extra set of clothes with your child tomorrow.',
    };
    this.details = samples[kind] ?? samples['Announcement'];
    this.toast.info('Draft generated with AI ✨ — feel free to edit');
  }
  useTemplate(body: string) { this.details = body; this.tplOpen.set(false); }
  async saveTemplate() {
    if (!this.tplName.trim() || !this.details.trim()) { this.toast.error('Add a template name and some text first'); return; }
    if (!(await this.data.addDiaryTemplate(this.tplName.trim(), this.details))) return;
    this.tplName = ''; this.addTplOpen.set(false);
    this.toast.show('Template saved');
  }

  validate(): string | null {
    const t = this.type();
    if (!this.children().length) return 'Please select at least one child';
    if (t === 'diary' && !this.choice().length) return 'Please select the type of communication';
    if (t === 'diary' && !this.details.trim()) return 'Please write a message';
    if (this.isMedia() && !this.files().length) return `Please choose ${t === 'photos' ? 'photos' : 'a video'} to upload`;
    if (t === 'play' && (!this.sub() || !this.choice().length)) return 'Please select activity type and name';
    if (['observation', 'star', 'health'].includes(t) && !this.choice().length) return 'Please select a type';
    if (t === 'observation' && !this.details.trim()) return 'Please add details';
    if (t === 'food' && !this.choice().length) return 'Please select a meal type';
    if (t === 'sleep' && (!this.from || !this.to)) return 'Please select sleep timings';
    if (t === 'sleep' && this.to <= this.from) return 'Sleep end time must be after the start time';
    if (t === 'play' && this.from && this.to && this.to <= this.from) return 'End time must be after start time';
    if (t === 'potty' && !this.choice().length) return 'Please select an activity type';
    if (this.details.length > 2000) return 'Details cannot exceed 2000 characters';
    return null;
  }

  async submit() {
    const err = this.validate();
    if (err) { this.toast.error(err); return; }
    if (this.submitting()) return;
    this.submitting.set(true);
    try {
      const t = this.type();
      // Attachments are uploaded first; the activity stores their URLs.
      const urls = await this.data.upload(this.rawFiles());
      if (!urls) return;
      const ok = await this.data.createActivity({
        type: API_TYPES[t], childIds: this.children(), choices: this.choice(), subType: this.sub() || null,
        details: this.details, fromTime: this.from ? apiTime(this.from) : null, toTime: this.to ? apiTime(this.to) : null,
        foodSource: t === 'food' ? this.foodSource : null, meals: t === 'food' ? this.meals() : null,
        growth: t === 'health' && this.choice()[0] === 'Growth' ? { heightCm: +this.growth.height || null, weightKg: +this.growth.weight || null } : null,
        media: urls.map((url, i) => ({ url, fileName: this.fileNames()[i] })),
      });
      if (!ok) return;
      this.toast.show(t === 'observation' ? 'Observation saved' : `${TITLES[t]} sent to ${this.children().length} child(ren)'s parents`);
      this.reset();
    } finally { this.submitting.set(false); }
  }

  reset() {
    this.children.set([]); this.choice.set([]); this.sub.set(''); this.files.set([]); this.fileNames.set([]); this.rawFiles.set([]); this.meals.set({});
    this.details = ''; this.search = ''; this.from = ''; this.to = ''; this.growth = { height: '', weight: '' };
  }
}
