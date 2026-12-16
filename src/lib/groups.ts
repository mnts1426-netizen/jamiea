"use client";

import { useEffect, useState } from "react";
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useAuth } from "@/components/Providers";

/* Study groups: shared between students, so they live outside each student's own folder (see firestore.rules). */

export type Group = { id: string; name: string; owner: string; members: string[]; names?: Record<string, string> };
export type Post = {
  id: string;
  authorUid: string;
  authorName: string;
  kind: "text" | "note" | "cards";
  text: string;
  title?: string;
  cards?: { front: string; back: string }[];
};

const me = () => {
  const u = auth().currentUser;
  if (!u) throw new Error("not signed in");
  return u;
};

// Codes without letters that look alike (0/O, 1/I).
const code = () => Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");

export async function createGroup(name: string, myName: string) {
  const id = code();
  await setDoc(doc(db(), "groups", id), { name, owner: me().uid, members: [me().uid], names: { [me().uid]: myName }, createdAt: serverTimestamp() });
  return id;
}

export async function joinGroup(id: string, myName: string) {
  const ref = doc(db(), "groups", id.trim().toUpperCase());
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error("not found");
  if ((snap.data().members as string[]).includes(me().uid)) return snap.id;
  await updateDoc(ref, { members: arrayUnion(me().uid), [`names.${me().uid}`]: myName });
  return snap.id;
}

export const leaveGroup = (id: string) => updateDoc(doc(db(), "groups", id), { members: arrayRemove(me().uid), [`names.${me().uid}`]: deleteField() });
export const deleteGroup = (id: string) => deleteDoc(doc(db(), "groups", id));
export const addPost = (gid: string, post: Omit<Post, "id" | "authorUid">) =>
  addDoc(collection(db(), "groups", gid, "posts"), { ...post, authorUid: me().uid, createdAt: serverTimestamp() });
export const removePost = (gid: string, pid: string) => deleteDoc(doc(db(), "groups", gid, "posts", pid));

export function useMyGroups() {
  const { user } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  useEffect(() => {
    if (!user) return;
    return onSnapshot(query(collection(db(), "groups"), where("members", "array-contains", user.uid)), (s) =>
      setGroups(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Group, "id">) }))),
    );
  }, [user]);
  return groups;
}

export function useGroup(id: string) {
  const [group, setGroup] = useState<Group | null | undefined>(undefined);
  const [posts, setPosts] = useState<Post[]>([]);
  useEffect(() => {
    const un1 = onSnapshot(
      doc(db(), "groups", id),
      (s) => setGroup(s.exists() ? { id: s.id, ...(s.data() as Omit<Group, "id">) } : null),
      () => setGroup(null),
    );
    const un2 = onSnapshot(
      query(collection(db(), "groups", id, "posts"), orderBy("createdAt", "desc")),
      (s) => setPosts(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Post, "id">) }))),
      () => setPosts([]),
    );
    return () => {
      un1();
      un2();
    };
  }, [id]);
  return { group, posts };
}
