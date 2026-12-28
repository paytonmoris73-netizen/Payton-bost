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
            var moss = Define("Moss", "Curious forest wanderer.", "#4E8B2A", "#7DB83A", "#8A6235", "#F4FFE8", d =>
            {
                d.bodyProfile = new[] { 0.12f, 0.24f, 0.29f, 0.26f, 0.14f };
                d.bodyHeight = 0.5f; d.headRadius = 0.21f; d.crest = CrestStyle.Antlers; d.crestSize = 0.16f; d.tufts = 34;
            });
            var ember = Define("Ember", "Never stops moving.", "#3A2420", "#5A2E20", "#FF8A1E", "#FFB347", d =>
            {
                d.bodyProfile = new[] { 0.08f, 0.17f, 0.25f, 0.33f, 0.18f };
                d.bodyHeight = 0.55f; d.headRadius = 0.18f; d.armThickness = 0.11f; d.handSize = 0.13f;
                d.crest = CrestStyle.FlameHorns; d.crestSize = 0.14f; d.glowSeams = 16;
            });
            var bubble = Define("Bubble", "Playful splash chaser.", "#1E78E6", "#5CC8FF", "#8FE3FF", "#FFFFFF", d =>
            {
                d.bodyProfile = new[] { 0.1f, 0.25f, 0.23f, 0.15f, 0.08f };
                d.bodyHeight = 0.46f; d.headRadius = 0.25f; d.armThickness = 0.08f; d.handSize = 0.12f; d.eyeSize = 0.062f;
                d.crest = CrestStyle.Antennae; d.crestSize = 0.14f;
            }, 0.6f);
            var zip = Define("Zip", "First to every hidden corner.", "#4A2380", "#6B34B5", "#C45CFF", "#F3DCFF", d =>
            {
                d.bodyProfile = new[] { 0.07f, 0.16f, 0.19f, 0.21f, 0.1f };
                d.bodyHeight = 0.52f; d.headRadius = 0.19f; d.armThickness = 0.07f; d.armLength = 0.38f;
                d.crest = CrestStyle.TallEars; d.crestSize = 0.15f;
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

        static CreatureDefinition Define(string name, string personality, string primary, string secondary,
            string accent, string glow, System.Action<CreatureDefinition> shape, float rim = 0.2f) =>
            ProjectBuilder.Asset<CreatureDefinition>("Creatures/" + name + ".asset", d =>
            {
                d.displayName = name;
                d.personality = personality;
                d.primary = ProjectBuilder.Stylized(name + "Primary", primary, 0f, rim);
                d.secondary = ProjectBuilder.Stylized(name + "Secondary", secondary, 0f, rim);
                d.accent = ProjectBuilder.Stylized(name + "Accent", accent, name == "Ember" ? 0.7f : 0.15f, rim);
                d.glow = ProjectBuilder.Stylized(name + "Glow", glow, 1f, 0f);
                d.dark = ProjectBuilder.Stylized("CreatureDark", "#141018", 0f, 0f);
                shape(d);
            });
    }
}
