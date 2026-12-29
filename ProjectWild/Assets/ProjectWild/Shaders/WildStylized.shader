// Single pass, texture free: vertex colour x tint, one sun, sky/ground ambient, fog.
Shader "ProjectWild/Stylized"
{
    Properties
    {
        _BaseColor ("Tint", Color) = (1,1,1,1)
        _SkyColor ("Sky ambient", Color) = (0.5,0.6,0.74,1)
        _GroundColor ("Ground ambient", Color) = (0.3,0.29,0.26,1)
        _SunColor ("Sun", Color) = (0.85,0.78,0.64,1)
        _SunDirection ("Sun direction", Vector) = (0.4,0.8,-0.3,0)
        _Rim ("Rim light", Range(0,1)) = 0.15
        _Glow ("Self glow", Range(0,1)) = 0
        _Sway ("Wind sway (weighted by vertex alpha)", Range(0,0.3)) = 0
        _Flow ("Flowing bands", Range(0,1)) = 0
        _Fog ("Fog amount", Range(0,1)) = 1
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" "Queue"="Geometry" }
        Pass
        {
            Tags { "LightMode"="UniversalForward" }
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_instancing
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            CBUFFER_START(UnityPerMaterial)
                half4 _BaseColor, _SkyColor, _GroundColor, _SunColor;
                float4 _SunDirection;
                half _Rim, _Glow, _Sway, _Flow, _Fog;
            CBUFFER_END

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS : NORMAL;
                half4 color : COLOR;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };
            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                half3 color : COLOR;
                half fog : TEXCOORD0;
                UNITY_VERTEX_OUTPUT_STEREO
            };

            Varyings vert(Attributes v)
            {
                Varyings o = (Varyings)0;
                UNITY_SETUP_INSTANCE_ID(v);
                UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
                float3 world = TransformObjectToWorld(v.positionOS.xyz);
                world.x += sin(_Time.y * 1.7 + world.x * 0.9 + world.z * 0.7) * _Sway * v.color.a;
                half3 n = TransformObjectToWorldNormal(v.normalOS);
                half3 view = normalize(GetWorldSpaceViewDir(world));
                // Wrapped diffuse: light bends around the silhouette instead of stopping dead at the terminator,
                // which is what keeps untextured geometry from reading as flat cardboard.
                half sun = saturate(dot(n, normalize(_SunDirection.xyz)) * 0.5 + 0.5);
                sun = sun * sun * (3.0 - 2.0 * sun);
                half3 light = lerp(_GroundColor.rgb, _SkyColor.rgb, saturate(n.y * 0.5 + 0.5)) + _SunColor.rgb * sun;
                light += _GroundColor.rgb * saturate(-n.y) * 0.3;   // bounce, so undersides are not dead
                half rim = pow(1.0 - saturate(dot(n, view)), 4.0) * _Rim;
                o.positionCS = TransformWorldToHClip(world);
                // Lit per vertex: cheap, and the meshes are dense enough for it.
                o.color = v.color.rgb * _BaseColor.rgb * lerp(light, half3(1.25, 1.25, 1.25), _Glow) + rim * _SkyColor.rgb;
                o.color *= 1.0 + _Flow * sin(world.y * 4.0 + _Time.y * 9.0 + world.x * 2.3 + world.z * 3.1);
                o.fog = ComputeFogFactor(o.positionCS.z);
                return o;
            }

            half4 frag(Varyings i) : SV_Target
            {
                UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(i);
                return half4(lerp(i.color, MixFog(i.color, i.fog), _Fog), 1);
            }
            ENDHLSL
        }
    }
}
