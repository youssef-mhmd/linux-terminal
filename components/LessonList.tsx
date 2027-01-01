import { CheckCircle, Circle, Lock } from '@phosphor-icons/react';
import { PARTS, syllabus } from '@/lib/course';
import { useOS } from '@/lib/os';

type Props = {
  go: (id: string) => void;
  quiz: () => void;
};

export default function LessonList({ go, quiz }: Props) {
  const { course, lesson } = useOS();
  return (
    <div className="scroll toc">
      <button className="go" onClick={quiz}>
        Take a quiz: 10 questions
      </button>
      {syllabus.map(({ part, title, chapters }) => {
        const locked = part === 2 && !course.unlocked;
        const progress = locked ? 1 : part;
        return (
          <div key={part} className={locked ? 'part shut' : 'part'}>
            <h2>
              {locked && <Lock size={20} weight="fill" aria-label="Locked" />}
              Part {part}: {title}
            </h2>
            <p>
              {locked && 'Finish Part 1 to unlock. '}
              {course.count(progress)} of {PARTS[progress].length} done{locked && '.'}
            </p>
            {chapters.map(([name, items]) =>
              locked ? (
                <div className="soon" key={name}>
                  <span>{name}</span>
                  <span>{items.length} lessons</span>
                </div>
              ) : (
                <section key={name}>
                  <h3>{name}</h3>
                  {items.map((item) => (
                    <button key={item.id} aria-current={item.id === lesson?.id} onClick={() => go(item.id)}>
                      {course.done.has(item.id) ? (
                        <CheckCircle size={20} weight="fill" className="ok" aria-label="Done" />
                      ) : (
                        <Circle size={20} aria-label="Not done" />
                      )}
                      <span>{item.title}</span>
                      <code>{item.name ?? item.cmd}</code>
                    </button>
                  ))}
                </section>
              ),
            )}
          </div>
        );
      })}
    </div>
  );
}
