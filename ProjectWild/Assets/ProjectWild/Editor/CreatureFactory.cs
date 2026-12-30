using ProjectWild.Creatures;
using UnityEditor;
using UnityEngine;

namespace ProjectWild.EditorTools
{
    /// <summary>MOSS, EMBER, BUBBLE and ZIP: definitions, materials and prefabs.</summary>
    public static class CreatureFactory
    {
        public static CreatureDefinition[] Build()
        {
            var moss = Define("Moss", "Curious forest wanderer.", CreatureKind.Moss, 0.2f, d =>
            {
                d.primary = "#4F8F27"; d.secondary = "#9BCB3C"; d.accent = "#8A5B2E"; d.glow = "#F2FFD9";
                d.bodyProfile = new[] { 0.09f, 0.18f, 0.21f, 0.25f, 0.27f, 0.13f };
                d.headRadius = 0.21f; d.crestSize = 0.17f;
            });
            var ember = Define("Ember", "Never stops moving.", CreatureKind.Ember, 0.12f, d =>
            {
                d.primary = "#3B2521"; d.secondary = "#5C352A"; d.accent = "#FF7A14"; d.glow = "#FFA51F";
                d.bodyProfile = new[] { 0.07f, 0.13f, 0.17f, 0.27f, 0.31f, 0.15f };
                d.bodyHeight = 0.55f; d.headRadius = 0.18f; d.armThickness = 0.125f; d.handSize = 0.14f; d.crestSize = 0.16f;
            });
            var bubble = Define("Bubble", "Playful splash chaser.", CreatureKind.Bubble, 0.75f, d =>
            {
                d.primary = "#1F7FE8"; d.secondary = "#63CFFF"; d.accent = "#A6ECFF"; d.glow = "#FFFFFF";
                d.bodyProfile = new[] { 0.1f, 0.22f, 0.22f, 0.18f, 0.17f, 0.09f };
                d.bodyHeight = 0.46f; d.headRadius = 0.235f; d.armThickness = 0.09f; d.handSize = 0.135f; d.eyeSize = 0.06f;
                d.lean = 0.05f; d.crestSize = 0.16f;
            });
            var zip = Define("Zip", "First to every hidden corner.", CreatureKind.Zip, 0.35f, d =>
            {
                d.primary = "#5A2AA8"; d.secondary = "#8B48D8"; d.accent = "#9A5BE0"; d.glow = "#F6DDFF";
                d.belly = "#CFC9DA";   // soft grey belly, like the reference
                d.bodyProfile = new[] { 0.11f, 0.2f, 0.26f, 0.29f, 0.28f, 0.14f };   // round and chunky
                d.bodyHeight = 0.48f; d.headRadius = 0.225f; d.eyeSize = 0.062f;
                d.armThickness = 0.09f; d.armLength = 0.4f; d.lean = 0.08f; d.crestSize = 0.15f;
            });

            var all = new[] { moss, ember, bubble, zip };
            foreach (var d in all)
            {
                var go = new GameObject(d.displayName, typeof(CreatureAppearance), typeof(CreatureAnimation), typeof(WildCreature));
                go.GetComponent<WildCreature>().definition = d;
                PrefabUtility.SaveAsPrefabAsset(go, ProjectBuilder.Root + "/Prefabs/" + d.displayName + ".prefab");
                Object.DestroyImmediate(go);
            }
            return all;
        }

        // Looks are regenerated on every build; duplicate an asset to keep a custom variant.
        static CreatureDefinition Define(string name, string personality, CreatureKind kind, float rim,
            System.Action<CreatureDefinition> shape)
        {
            var d = ProjectBuilder.Asset<CreatureDefinition>("Creatures/" + name + ".asset", _ => { });
            d.displayName = name;
            d.personality = personality;
            d.kind = kind;
            d.surface = ProjectBuilder.Stylized(name + "Surface", "#FFFFFF", 0f, rim);
            d.emissive = ProjectBuilder.Stylized(name + "Emissive", "#FFFFFF", 1f, 0f);
            shape(d);
            EditorUtility.SetDirty(d);
            return d;
        }
    }
}
