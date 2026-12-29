using System;
using System.IO;
using UnityEngine;

namespace ProjectWild.Core
{
    /// <summary>One player's replicated state. Transport independent.</summary>
    public struct PlayerSnapshot
    {
        /// <summary>Bytes on the wire. Head is full precision, hands are millimetre offsets from it.</summary>
        public const int Size = 4 + 4 + 12 + 4 + 2 * (6 + 4) + 1 + 1 + 1;

        public int playerId;
        public float time;
        public Vector3 head, leftHand, rightHand;
        public Quaternion headRotation, leftRotation, rightRotation;
        public byte creature;
        public PlayerRole role;
        /// <summary>Voice loudness 0..255, so a remote WILD pulls the same face you do.</summary>
        public byte voice;

        public void Write(BinaryWriter w)
        {
            w.Write(playerId);
            w.Write(time);
            w.Write(head.x); w.Write(head.y); w.Write(head.z);
            w.Write(Pack(headRotation));
            WriteOffset(w, leftHand - head); w.Write(Pack(leftRotation));
            WriteOffset(w, rightHand - head); w.Write(Pack(rightRotation));
            w.Write(creature);
            w.Write((byte)role);
            w.Write(voice);
        }

        public static PlayerSnapshot Read(BinaryReader r)
        {
            var s = new PlayerSnapshot { playerId = r.ReadInt32(), time = r.ReadSingle() };
            s.head = new Vector3(r.ReadSingle(), r.ReadSingle(), r.ReadSingle());
            s.headRotation = Unpack(r.ReadUInt32());
            s.leftHand = s.head + ReadOffset(r); s.leftRotation = Unpack(r.ReadUInt32());
            s.rightHand = s.head + ReadOffset(r); s.rightRotation = Unpack(r.ReadUInt32());
            s.creature = r.ReadByte();
            s.role = (PlayerRole)r.ReadByte();
            s.voice = r.ReadByte();
            return s;
        }

        static void WriteOffset(BinaryWriter w, Vector3 v) { w.Write(Short(v.x)); w.Write(Short(v.y)); w.Write(Short(v.z)); }
        static short Short(float metres) => (short)Math.Max(-32767f, Math.Min(32767f, metres * 1000f));
        static Vector3 ReadOffset(BinaryReader r) =>
            new Vector3(r.ReadInt16() / 1000f, r.ReadInt16() / 1000f, r.ReadInt16() / 1000f);

        const float Range = 0.7071068f; // the three smallest components of a unit quaternion fit in this

        /// <summary>"Smallest three": 2 bits pick the dropped component, 10 bits for each of the others.</summary>
        static uint Pack(Quaternion q)
        {
            int largest = 0;
            for (int i = 1; i < 4; i++)
                if (Math.Abs(Component(q, i)) > Math.Abs(Component(q, largest))) largest = i;
            float sign = Component(q, largest) < 0f ? -1f : 1f;
            uint packed = (uint)largest;
            int shift = 2;
            for (int i = 0; i < 4; i++)
            {
                if (i == largest) continue;
                float unit = Math.Max(0f, Math.Min(1f, (Component(q, i) * sign + Range) / (2f * Range)));
                packed |= (uint)(unit * 1023f + 0.5f) << shift;
                shift += 10;
            }
            return packed;
        }

        static Quaternion Unpack(uint packed)
        {
            int largest = (int)(packed & 3);
            float x = 0f, y = 0f, z = 0f, w = 0f, sum = 0f;
            int shift = 2;
            for (int i = 0; i < 4; i++)
            {
                if (i == largest) continue;
                float c = ((packed >> shift) & 1023) / 1023f * 2f * Range - Range;
                shift += 10;
                sum += c * c;
                if (i == 0) x = c; else if (i == 1) y = c; else if (i == 2) z = c; else w = c;
            }
            float rest = (float)Math.Sqrt(Math.Max(0f, 1f - sum));
            if (largest == 0) x = rest; else if (largest == 1) y = rest; else if (largest == 2) z = rest; else w = rest;
            return new Quaternion(x, y, z, w);
        }

        static float Component(Quaternion q, int i) => i == 0 ? q.x : i == 1 ? q.y : i == 2 ? q.z : q.w;
    }
}
