import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { DateField } from '@/components/forms/pickers';
import { TaskRow } from '@/components/rows';
import { Button, Empty, Field, Header, Progress, Row, Screen, Section, text } from '@/components/ui';
import { Sheet, useConfirm } from '@/components/ui/Sheet';
import { toKey } from '@/logic/dates';
import { compareTasks, projectStats } from '@/logic/tasks';
import { useActions, useData } from '@/state/data';
import { useToggleTask } from '@/state/useToggleTask';
import type { Project } from '@/types';

export default function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, ready } = useData('projects');
  const project = items.find((p) => p.id === id);
  if (!project) return <Screen><Header title={ready ? 'Project not found' : 'Loading…'} back /></Screen>;
  return <Detail key={project.id} project={project} />;
}

const openTask = (t: { id: string }) => router.push({ pathname: '/task', params: { id: t.id } });

function Detail({ project }: { project: Project }) {
  const { items: tasks } = useData('tasks');
  const { save, remove } = useActions();
  const toggle = useToggleTask();
  const confirm = useConfirm();
  const [title, setTitle] = useState(project.title);
  const [description, setDescription] = useState(project.description);
  const [adding, setAdding] = useState(false);
  const today = toKey(new Date());
  const stats = projectStats(tasks, project.id, today);
  const mine = tasks.filter((t) => t.projectId === project.id).sort((a, b) => compareTasks(a, b));
  const others = tasks.filter((t) => t.projectId !== project.id && !t.done);
  const dirty = title.trim() !== project.title || description.trim() !== project.description;

  return (
    <Screen>
      <Header title={project.title} back />
      <Text style={text.label}>{stats.done} of {stats.total} tasks done · {Math.round(stats.ratio * 100)}%{stats.overdue ? ` · ${stats.overdue} overdue` : ''}</Text>
      <Progress ratio={stats.ratio} label="Project progress" />
      <Field label="Project title" value={title} onChangeText={setTitle} maxLength={100} />
      <Field label="Project description" value={description} onChangeText={setDescription} multiline maxLength={2000} />
      {dirty && <Button title="Save changes" disabled={!title.trim()} onPress={() => save('projects', { ...project, title: title.trim(), description: description.trim() })} />}
      <DateField label="Deadline" value={project.due} onChange={(due) => save('projects', { ...project, due })} clearable />
      <Section title="Tasks" action="Add existing" onAction={() => setAdding(true)} />
      {!mine.length && <Empty icon="checkbox-outline" title="No tasks in this project" />}
      {mine.map((t) => <TaskRow key={t.id} task={t} today={today} onToggle={toggle} onOpen={openTask} />)}
      <Button title="New task in project" variant="glass" icon="add" onPress={() => router.push({ pathname: '/task', params: { projectId: project.id } })} />
      <Button
        title="Delete project" variant="danger"
        onPress={() => confirm({
          title: 'Delete this project?', message: 'Its tasks are kept, without a project.',
          choices: [{ label: 'Delete project', danger: true, run: () => {
            mine.forEach((t) => save('tasks', { ...t, projectId: null }));
            remove('projects', project.id);
            router.back();
          } }],
        })}
      />
      <Sheet visible={adding} title="Move a task here" onClose={() => setAdding(false)}>
        {!others.length && <Text style={text.body}>No other open tasks.</Text>}
        {others.map((t) => <Row key={t.id} title={t.title} onPress={() => { save('tasks', { ...t, projectId: project.id }); setAdding(false); }} />)}
      </Sheet>
    </Screen>
  );
}
